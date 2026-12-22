// Green Street east of Wright Street (Urbana): the three buildings still left as generic boxes on the stretch, modelled
// from photos (MechSE / Grainger Engineering galleries, Wikimedia Commons, the 1962 church booklet "Symbolism in Stone and
// Glass") and aerial imagery, on their OSM outlines.
//  - Sidney Lu Mechanical Engineering Building, Green Street from Mathews to Goodwin. The 1890s-1900s three-storey
//    red-brick lab block (limestone water table, sills and coping, three-light green-glazed steel windows, a tall
//    limestone entrance bay with paired windows on the centre walk) and, at the Goodwin corner, the 2019 addition:
//    a four-storey limestone-and-brick box set back behind a raised terrace with railings, steps and grass beds. Its
//    Green Street front is a curtain-wall atrium of blue-green glass with photovoltaic panes, three louvred aluminium
//    sunshades on diagonal rods and an entrance canopy, between a charcoal metal stair slot against the old building
//    and a solid limestone end; on Goodwin a full-height glass slot at the corner, a limestone ground floor and brick
//    above with a long limestone recess per floor (a wide window at one end, a narrow one at the other); ribbon
//    windows over the old roof; a louvred grey penthouse.
//  - Wesley United Methodist Church (1959, Harold E. Wagoner), on the lawn south of Green between Mathews and
//    Goodwin: grey Indiana limestone in a stripped-Gothic cross plan. A 104 ft stone tower on the north front, its
//    shaft cut by vertical piers and channels, stepping in to a crown of stepped pinnacles with belfry slits, under an
//    85 ft octagonal needle spire and cross; a low arched entrance porch in front of the tower (WELCOME / STUDENTS
//    banners) and a flat narthex block beside it; the nave widens in steps, each with a tall narrow stained-glass slot
//    beside a buttress pier that rises past the eaves; tall three-light transept windows under carved panels, a
//    42 ft single-lancet chancel window, a steep slate roof with coped stone gables; the flat-roofed two-storey
//    educational wing running east to the Foundation.
//  - Wesley Foundation (1921, "Jacobean"; Etc. Coffeehouse) on the Green/Goodwin corner: the same limestone and slate,
//    a U open to Green Street round a small court: steep coped gables with kneelers and finials, stone-mullioned
//    and transomed leaded windows under hood moulds, a two-storey canted oriel with a parapet, a Tudor-arched door
//    under a lantern and the yellow Etc sign, stone chimneys.
// Everything is merged into six meshes (brick, limestone, smooth stone/concrete, glass, metal, slate).
import { drawDoor } from './door-kit.js';
export const meta = { name: 'Green Street east', osm: ['w137918154', 'w137918184', 'w138520017'] };

export function build(kit) {
  const { THREE } = kit;
  const V3 = THREE.Vector3, V2 = THREE.Vector2;

  // ---------------------------------------------------------------- buckets: triangles per colour, per material
  const mk = () => ({ t: new Map(), g: [] });
  const Bk = mk(), Ls = mk(), Sm = mk(), Gl = mk(), Mt = mk(), Sl = mk();
  // current local -> world transform (each building is drawn in its own frame)
  const XF = new THREE.Matrix4();
  let PHI = 0, OX = 0, OZ = 0;
  const setXF = (ox, oz, phi) => { OX = ox; OZ = oz; PHI = phi; XF.makeRotationY(phi).setPosition(ox, 0, oz); };
  const tv = new V3();
  const X = (p) => { tv.set(p[0], p[1], p[2]).applyMatrix4(XF); return [tv.x, tv.y, tv.z]; };
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const crs = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  function tri(M, col, a, b, c, hint) {
    let T = M.t.get(col); if (!T) M.t.set(col, T = []);
    const A = X(a), B = X(b), C = X(c);
    if (hint && dot(crs(sub(b, a), sub(c, a)), hint) < 0) T.push(...A, ...C, ...B); else T.push(...A, ...B, ...C);
  }
  const quad = (M, col, a, b, c, d, hint) => { tri(M, col, a, b, c, hint); tri(M, col, a, c, d, hint); };
  const addG = (M, col, g) => { g.applyMatrix4(XF); kit.tint(g, col); M.g.push(g); return g; };
  const bx = (M, col, x0, x1, y0, y1, z0, z1) => addG(M, col, kit.box(x1 - x0, y1 - y0, z1 - z0, (x0 + x1) / 2, y0, (z0 + z1) / 2));
  const slab = (M, col, ring, y0, y1, holes) => addG(M, col, kit.extrude(ring, y0, y1, holes || []));
  // a box from p to q with cross-section a (sideways) x b (along up)
  function beam(M, col, p, q, a, b, up = [0, 1, 0]) {
    const P = new V3(...p), Q = new V3(...q), L = P.distanceTo(Q);
    const g = new THREE.BoxGeometry(a, b, L);
    g.applyMatrix4(new THREE.Matrix4().lookAt(P, Q, new V3(...up)));
    g.translate((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2); return addG(M, col, g);
  }
  const cyl = (M, col, r0, r1, h, x, y, z, seg = 8, open = false) => addG(M, col, kit.cyl(r0, r1, h, x, y, z, seg, open));
  // collision box in the current frame
  const colBox = (x0, x1, z0, z1, h) => {
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, c = Math.cos(PHI), s = Math.sin(PHI);
    kit.collideBox(OX + cx * c + cz * s, OZ - cx * s + cz * c, x1 - x0, z1 - z0, -PHI, h);
  };
  const hsh = (a, b = 0) => { const r = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return r - Math.floor(r); };

  // A facade plane from p to q (local x/z) with the outside on the right of p->q (normal (-dz, dx)).
  // P(u, y, dep): u along from p, dep > 0 behind the face, dep < 0 in front of it.
  function face(px, pz, qx, qz) {
    const L = Math.hypot(qx - px, qz - pz), dx = (qx - px) / L, dz = (qz - pz) / L, nx = -dz, nz = dx;
    const m = new THREE.Matrix4().makeBasis(new V3(dx, 0, dz), new V3(0, 1, 0), new V3(nx, 0, nz)).setPosition(px, 0, pz);
    return { m, L, n: [nx, 0, nz], d: [dx, 0, dz], P: (u, y, dep = 0) => [px + dx * u - nx * dep, y, pz + dz * u - nz * dep] };
  }
  // box in facade space: u0..u1 along, y0..y1 up, depth d0..d1 (inward positive)
  function fbx(M, col, fr, u0, u1, y0, y1, d0, d1) {
    const g = new THREE.BoxGeometry(u1 - u0, y1 - y0, d1 - d0);
    g.translate((u0 + u1) / 2, (y0 + y1) / 2, -(d0 + d1) / 2); g.applyMatrix4(fr.m); return addG(M, col, g);
  }
  const fq = (M, col, fr, u0, u1, y0, y1, dep) => quad(M, col, fr.P(u0, y0, dep), fr.P(u1, y0, dep), fr.P(u1, y1, dep), fr.P(u0, y1, dep), fr.n);
  // raw box in wall space with only some faces (f front, t top, b bottom, l left, r right, k back); dep0 > dep1 (dep1 = front)
  function fw(M, col, fr, u0, u1, y0, y1, dep0, dep1, faces) {
    const P = fr.P, n = fr.n, d = fr.d;
    if (faces.includes('f')) quad(M, col, P(u0, y0, dep1), P(u1, y0, dep1), P(u1, y1, dep1), P(u0, y1, dep1), n);
    if (faces.includes('t')) quad(M, col, P(u0, y1, dep0), P(u1, y1, dep0), P(u1, y1, dep1), P(u0, y1, dep1), [0, 1, 0]);
    if (faces.includes('b')) quad(M, col, P(u0, y0, dep0), P(u1, y0, dep0), P(u1, y0, dep1), P(u0, y0, dep1), [0, -1, 0]);
    if (faces.includes('l')) quad(M, col, P(u0, y0, dep0), P(u0, y0, dep1), P(u0, y1, dep1), P(u0, y1, dep0), [-d[0], 0, -d[2]]);
    if (faces.includes('r')) quad(M, col, P(u1, y0, dep0), P(u1, y0, dep1), P(u1, y1, dep1), P(u1, y1, dep0), d);
    if (faces.includes('k')) quad(M, col, P(u0, y0, dep0), P(u1, y0, dep0), P(u1, y1, dep0), P(u0, y1, dep0), [-n[0], 0, -n[2]]);
  }
  // outline of an opening: square, round-headed (arch) or four-centred Tudor (tudor)
  function holePts(h) {
    const a = h.u0, b = h.u1;
    if (h.arch || h.tudor || h.pointed) {
      const s = 8, p = [[a, h.y0], [b, h.y0]], r = (b - a) / 2, uc = (a + b) / 2;
      for (let i = 0; i <= s; i++) {
        const t = i / s * Math.PI, cx = Math.cos(t), sy = Math.sin(t);
        const k = h.tudor ? 0.42 : h.pointed ? 1.25 : 1;                  // rise relative to half-width
        const yy = h.pointed ? Math.pow(sy, 0.75) : Math.pow(sy, h.tudor ? 0.6 : 1);
        p.push([uc + cx * r, h.y1 + yy * r * k]);
      }
      return p;
    }
    return [[a, h.y0], [b, h.y0], [b, h.y1], [a, h.y1]];
  }
  const shapeOf = (pts) => new THREE.Shape(pts.map(([u, y]) => new V2(u, y)));
  function flat(M, col, fr, pts, dep) { const g = new THREE.ShapeGeometry(shapeOf(pts)); g.translate(0, 0, -dep); g.applyMatrix4(fr.m); return addG(M, col, g); }
  // wall face with openings: reveals (M unless h.rev) and glass at depth h.D (or none for h.noGlass)
  function wall(M, col, fr, u0, u1, y0, y1, holes, D = 0.22) {
    const sh = shapeOf([[u0, y0], [u1, y0], [u1, y1], [u0, y1]]);
    for (const h of holes) sh.holes.push(new THREE.Path(holePts(h).map(([u, y]) => new V2(u, y))));
    const g = new THREE.ShapeGeometry(sh); g.applyMatrix4(fr.m); addG(M, col, g);
    for (const h of holes) {
      const p = holePts(h), n = p.length, dd = h.D ?? D;
      let cu = 0, cy = 0; for (const [u, y] of p) { cu += u; cy += y; } cu /= n; cy /= n;
      for (let i = 0; i < n; i++) {
        const a = p[i], b = p[(i + 1) % n], mu = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
        const RM = h.rev ? h.rev[0] : M, rc = h.rev ? (i === 0 && h.rev[2] ? h.rev[2] : h.rev[1]) : col;
        quad(RM, rc, fr.P(a[0], a[1]), fr.P(b[0], b[1]), fr.P(b[0], b[1], dd), fr.P(a[0], a[1], dd), [fr.d[0] * (cu - mu), cy - my, fr.d[2] * (cu - mu)]);
      }
      if (!h.noGlass) flat(Gl, h.glass || '#3a4448', fr, p, dd);
    }
  }
  // a doorway (door-kit.js) round u in a face, its glass at depth dep, frame and leaves in one paint
  const doorway = (fr, u, dep, o, col) => drawDoor(o, u, dep, (role, ...r) => { if (role === 'glass') fq(Gl, '#3a4448', fr, ...r.slice(0, 5)); else fbx(Mt, role === 'pull' ? '#c6cacc' : col, fr, ...r); });
  // gable roof over a rectangle: ridge along 'x' or 'z'; slopes overhang by ov at the eaves and og at the ends
  function gableRoof(M, col, x0, x1, z0, z1, yE, yR, axis, ov = 0.25, og = 0.2, th = 0.18, soffit = '#5b5650') {
    const S = (a, b, c, d, hint) => quad(M, col, a, b, c, d, hint);
    if (axis === 'z') {
      const xm = (x0 + x1) / 2, hw = (x1 - x0) / 2, k = (yR - yE) / hw, ye = yE - ov * k, za = z0 - og, zb = z1 + og;
      for (const s of [-1, 1]) {
        const xe = xm + s * (hw + ov);
        S([xe, ye, za], [xm, yR, za], [xm, yR, zb], [xe, ye, zb], [s * k, 1, 0]);
        quad(Sm, soffit, [xe, ye - th, za], [xm, yR - th, za], [xm, yR - th, zb], [xe, ye - th, zb], [-s * k, -1, 0]);
        quad(Sm, soffit, [xe, ye - th, za], [xe, ye, za], [xe, ye, zb], [xe, ye - th, zb], [s, 0, 0]);
        for (const [z, sz] of [[za, -1], [zb, 1]]) quad(Sm, soffit, [xe, ye - th, z], [xm, yR - th, z], [xm, yR, z], [xe, ye, z], [0, 0, sz]);
      }
    } else {
      const zm = (z0 + z1) / 2, hw = (z1 - z0) / 2, k = (yR - yE) / hw, ye = yE - ov * k, xa = x0 - og, xb = x1 + og;
      for (const s of [-1, 1]) {
        const ze = zm + s * (hw + ov);
        S([xa, ye, ze], [xa, yR, zm], [xb, yR, zm], [xb, ye, ze], [0, 1, s * k]);
        quad(Sm, soffit, [xa, ye - th, ze], [xa, yR - th, zm], [xb, yR - th, zm], [xb, ye - th, ze], [0, -1, -s * k]);
        quad(Sm, soffit, [xa, ye - th, ze], [xa, ye, ze], [xb, ye, ze], [xb, ye - th, ze], [0, 0, s]);
        for (const [x, sx] of [[xa, -1], [xb, 1]]) quad(Sm, soffit, [x, ye - th, ze], [x, yR - th, zm], [x, yR, zm], [x, ye, ze], [sx, 0, 0]);
      }
    }
  }
  // coped stone gable: the gable wall triangle (face fr, u0..u1 at eave height yE, apex yA) standing proud of the roof
  // by 'up', a coping slab along each rake, kneelers at the feet and a finial block at the apex
  function copedGable(M, col, fr, u0, u1, yE, yA, up = 0.45, cw = 0.5, kneel = true, fin = true, ccol) {
    const um = (u0 + u1) / 2, cc = ccol || col;
    // the face, its back (visible above the roof), both up to the underside of the coping
    for (const [d, s] of [[0, 1], [cw * 0.8, -1]]) for (const u of [u0, u1])
      quad(M, col, fr.P(u, yE, d), fr.P(um, yE, d), fr.P(um, yA + up + 0.07, d), fr.P(u, yE + up, d), [fr.n[0] * s, 0, fr.n[2] * s]);
    for (const s of [-1, 1]) {
      const ue = s < 0 ? u0 - 0.08 : u1 + 0.08;
      const a = fr.P(ue, yE + up - 0.05, -0.08), b = fr.P(um, yA + up + 0.06, -0.08);
      const a2 = fr.P(ue, yE + up - 0.05, cw), b2 = fr.P(um, yA + up + 0.06, cw);
      const t = 0.22;
      quad(M, cc, a, b, [b[0], b[1] + t, b[2]], [a[0], a[1] + t, a[2]], fr.n);
      quad(M, cc, [a[0], a[1] + t, a[2]], [b[0], b[1] + t, b[2]], [b2[0], b2[1] + t, b2[2]], [a2[0], a2[1] + t, a2[2]], [0, 1, 0]);
      quad(M, cc, a, a2, b2, b, [0, -1, 0]);
      quad(M, cc, a2, b2, [b2[0], b2[1] + t, b2[2]], [a2[0], a2[1] + t, a2[2]], [-fr.n[0], 0, -fr.n[2]]);
      // outer rake edge
      const o = s < 0 ? [a, [a[0], a[1] + t, a[2]], [a2[0], a2[1] + t, a2[2]], a2] : null;
      if (o) quad(M, cc, o[0], o[1], o[2], o[3], [-fr.d[0], 0, -fr.d[2]]); else quad(M, cc, a, [a[0], a[1] + t, a[2]], [a2[0], a2[1] + t, a2[2]], a2, fr.d);
      if (kneel) fbx(M, cc, fr, s < 0 ? u0 - 0.12 : u1 - 0.55, s < 0 ? u0 + 0.55 : u1 + 0.12, yE - 0.35, yE + up + 0.12, -0.1, cw);
    }
    if (fin) fbx(M, cc, fr, um - 0.22, um + 0.22, yA + up, yA + up + 0.75, -0.1, cw * 0.9);
  }

  // ======================================================================================== Sidney Lu MEB
  // Local frame: x along Green Street (east), z south; origin at the old block's south-west corner.
  setXF(161.8, -371.9, Math.atan2(1.4, 73.7));
  {
    const C = { brick: '#7f4a3b', brickN: '#6f4337', lime: '#d6cfbd', limeN: '#dcd8cc', joint: '#aaa59a', cope: '#cfc8b6',
      frame: '#c3cbc3', glassO: '#7f9c92', glassN: '#5d8296', pv: '#2c3d63', pv2: '#3a4f7c', alu: '#9aa1a6', char: '#3c3f42',
      roof: '#8d8d88', conc: '#c4c0b6', rail: '#8f9498', mulch: '#4a3a2c', grass: '#a29a68', grassG: '#6b7a44' };
    const R1 = [1.5, 4.0], R2 = [5.4, 8.0], R3 = [9.4, 12.0];
    const PAR = 15.2, DECK = 14.6;
    const AF = [1.0, 5.4, 9.6, 13.8], AR = 18.0, APAR = 19.2;   // addition floor levels, roof, parapet
    const XA = 73.7, XE = 100.66, ZA = -2.3, ZN = -22.79;       // addition west/east, south/north faces

    // old-building window: opening, light green-grey steel frame (three lights, a hopper below), limestone sill
    function oldWin(fr, holes, u, w, row, full = true) {
      const h = { u0: u - w / 2, u1: u + w / 2, y0: row[0], y1: row[1], glass: C.glassO, rev: [Bk, C.brick, C.lime] };
      holes.push(h);
      const d = 0.19, t = 0.07;
      const q = (a, b, c, e) => fq(Mt, C.frame, fr, a, b, c, e, d);
      q(h.u0, h.u0 + t, h.y0, h.y1); q(h.u1 - t, h.u1, h.y0, h.y1); q(h.u0, h.u1, h.y0, h.y0 + t); q(h.u0, h.u1, h.y1 - t, h.y1);
      if (full) {
        for (const f of [1 / 3, 2 / 3]) { const uu = h.u0 + w * f; q(uu - 0.035, uu + 0.035, h.y0 + t, h.y1 - t); }
        const yt = h.y0 + (h.y1 - h.y0) * 0.36; q(h.u0 + t, h.u1 - t, yt - 0.04, yt + 0.04);
      } else q(u - 0.035, u + 0.035, h.y0 + t, h.y1 - t);
      fw(Sm, C.lime, fr, h.u0 - 0.06, h.u1 + 0.06, h.y0 - 0.12, h.y0, 0, -0.06, 'ftlr');
      return h;
    }
    // brick facade of the old building: water table, parapet coping, a window grid
    function oldFace(fr, cols, w, top = PAR, rows = [R1, R2, R3], full = true, extra) {
      const holes = [];
      for (const u of cols) for (const r of rows) oldWin(fr, holes, u, w, r, full);
      if (extra) extra(holes);
      wall(Bk, C.brick, fr, 0, fr.L, 0.9, top, holes);
      fw(Sm, C.lime, fr, -0.06, fr.L + 0.06, -0.3, 0.9, 0, -0.07, 'ft');
      fw(Sm, C.cope, fr, -0.05, fr.L + 0.05, top, top + 0.22, 0.32, -0.05, 'ftblrk');
    }
    const span = (L, sp, m = 2.6) => { const n = Math.max(1, Math.floor((L - 2 * m) / sp) + 1), a = (L - (n - 1) * sp) / 2, o = []; for (let i = 0; i < n; i++) o.push(a + i * sp); return o; };

    // --- Green Street front of the old block
    {
      const fr = face(0, 0, XA, 0), holes = [];
      const BU0 = 41.6, BU1 = 47.4, BT = 16.4;
      for (let k = 0; k < 8; k++) for (const r of [R1, R2, R3]) oldWin(fr, holes, 3.3 + 5.0 * k, 1.9, r);
      for (const u of [52.2, 58.0, 63.8]) for (const r of [R1, R2, R3]) oldWin(fr, holes, u, 2.5, r);
      wall(Bk, C.brick, fr, 0, BU0, 0.9, PAR, holes.filter(h => h.u1 < BU0));
      wall(Bk, C.brick, fr, BU0, XA, 0.9, PAR + 0.6, holes.filter(h => h.u0 > BU0));
      fw(Sm, C.lime, fr, -0.06, XA, -0.3, 0.9, 0, -0.07, 'ft');
      fw(Sm, C.cope, fr, -0.05, BU0, PAR, PAR + 0.22, 0.32, -0.05, 'ftblk');
      fw(Sm, C.cope, fr, BU1, XA + 0.05, PAR + 0.6, PAR + 0.82, 0.32, -0.05, 'ftbrk');
      fw(Bk, C.brick, fr, BU1, XA, PAR, PAR + 0.6, 0.3, 0, 'lrk');
      // limestone entrance bay: paired narrow windows on the upper floors, the door below with a transom
      const bf = face(BU0, 0.45, BU1, 0.45), bh = [];
      for (const r of [R2, R3]) for (const uu of [1.75, 4.05]) {
        const h = { u0: uu - 0.45, u1: uu + 0.45, y0: r[0] - 0.2, y1: r[1] + 0.3, glass: C.glassO }; bh.push(h);
        fq(Mt, C.frame, bf, h.u0, h.u1, (h.y0 + h.y1) / 2 - 0.04, (h.y0 + h.y1) / 2 + 0.04, 0.18);
        fq(Mt, C.frame, bf, uu - 0.03, uu + 0.03, h.y0, h.y1, 0.18);
      }
      const dh = { u0: 1.6, u1: 4.2, y0: 0.15, y1: 3.3, glass: '#3d4a4c', D: 0.35 }; bh.push(dh);
      const th = { u0: 1.6, u1: 4.2, y0: 3.5, y1: 4.3, glass: C.glassO, D: 0.35 }; bh.push(th);
      wall(Sm, C.lime, bf, 0, BU1 - BU0, -0.3, BT, bh);
      quad(Sm, C.lime, fr.P(BU0, -0.3, 0), fr.P(BU0, -0.3, -0.45), fr.P(BU0, BT, -0.45), fr.P(BU0, BT, 0), [-fr.d[0], 0, -fr.d[2]]);
      quad(Sm, C.lime, fr.P(BU1, -0.3, 0), fr.P(BU1, -0.3, -0.45), fr.P(BU1, BT, -0.45), fr.P(BU1, BT, 0), fr.d);
      fw(Sm, C.cope, fr, BU0 - 0.1, BU1 + 0.1, BT, BT + 0.3, 0.32, -0.55, 'ftblrk');
      fw(Sm, C.lime, fr, BU0, BU1, PAR, BT, 0.3, 0, 'lrk');                                          // its back over the roof
      fw(Sm, C.lime, fr, BU0 + 0.3, BU1 - 0.3, 13.0, 15.6, -0.45, -0.55, 'ftblr');                   // raised panel
      for (const y of [4.75, 8.85]) fw(Sm, C.cope, fr, BU0 - 0.05, BU1 + 0.05, y, y + 0.22, -0.4, -0.55, 'ftblr');   // string courses
      doorway(bf, 2.9, 0.34, { w: 2.6, h: 3.15, y0: 0.15, leaf: 2.3, pull: 'bar' }, '#2e2a26');
      // brick plaza and steps on the centre walk
      slab(Bk, '#9c6a55', [[BU0 - 1.2, 0.45], [BU1 + 1.2, 0.45], [BU1 + 1.2, 7.4], [BU0 - 1.2, 7.4]], -0.2, 0.12);
      fw(Sm, C.conc, fr, BU0 + 0.6, BU1 - 0.6, 0.0, 0.15, -0.45, -1.4, 'ftlr');
    }
    // east return of the old front (in front of the addition) and the rest of the old outline
    oldFace(face(XA, 0, XA, ZA), [], 1.9);
    {
      const RING = [[XA, -20.7], [61.84, -20.7], [61.84, -18.13], [40.33, -18.13], [40.33, -63.95], [-2.4, -63.95], [-2.4, -30.67], [0.97, -30.67], [0.97, -13.04], [0, -13.0], [0, 0]];
      for (let i = 0; i < RING.length - 1; i++) {
        const [px, pz] = RING[i], [qx, qz] = RING[i + 1], fr = face(px, pz, qx, qz);
        if (fr.L < 3) { oldFace(fr, [], 1.9); continue; }
        oldFace(fr, span(fr.L, 5.0), 1.9, PAR, [R1, R2, R3], i === 7 || i === 9);
      }
      // roof deck, inner parapet, rooftop units
      const OR = [[0, 0], [XA, 0], [XA, -20.7], [61.84, -20.7], [61.84, -18.13], [40.33, -18.13], [40.33, -63.95], [-2.4, -63.95], [-2.4, -30.67], [0.97, -30.67], [0.97, -13.04], [0, -13.0]];
      slab(Sm, C.roof, kit.offset(OR, -0.05), DECK - 0.3, DECK);
      slab(Bk, C.brick, kit.offset(OR, -0.03), DECK, PAR, [kit.offset(OR, -0.3)]);
      for (const [x, z, w, d, h] of [[8, -40, 3.2, 2.2, 1.6], [20, -52, 4.5, 3, 2.0], [30, -35, 2.4, 2.4, 1.2], [14, -9, 2.6, 1.8, 1.3], [55, -11, 3.6, 2.4, 1.8], [33, -58, 2.2, 1.6, 1.1], [3, -24, 1.4, 1.4, 0.9]])
        bx(Mt, '#9ea3a5', x - w / 2, x + w / 2, DECK, DECK + h, z - d / 2, z + d / 2);
      bx(Mt, '#7b8084', 64.5, 72.0, DECK, DECK + 2.6, -14.5, -8.0);                                 // louvred mechanical screen
      for (let y = DECK + 0.3; y < DECK + 2.5; y += 0.32) bx(Mt, '#8e9397', 64.4, 72.1, y, y + 0.06, -8.08, -8.0);
    }

    // --- the addition
    // limestone panel joints on a face region
    function joints(fr, u0, u1, y0, y1, ph = 0.95, pw = 1.6, dep = -0.005) {
      for (let y = y0 + ph; y < y1 - 0.05; y += ph) fq(Sm, C.joint, fr, u0, u1, y - 0.012, y + 0.012, dep);
      let row = 0;
      for (let y = y0; y < y1 - 0.05; y += ph, row++) {
        const off = (row % 2) * pw / 2;
        for (let u = u0 + pw - off; u < u1 - 0.1; u += pw) fq(Sm, C.joint, fr, u - 0.012, u + 0.012, y, Math.min(y1, y + ph), dep);
      }
    }
    // south (Green Street) front: stair slot, atrium curtain wall, limestone end
    const XS0 = XA, XS1 = 76.0, XG1 = 93.4;                        // stair slot, glass from XS1 to XG1, limestone to XE
    {
      const fr = face(XA, ZA, XE, ZA);
      // charcoal ribbed metal stair slot, set back, with a narrow window strip
      const sf = face(XS0, ZA - 0.6, XS1, ZA - 0.6);
      fq(Mt, C.char, sf, 0, sf.L, AF[0], APAR + 0.3, 0);
      for (let y = AF[0] + 0.4; y < APAR; y += 0.45) fw(Mt, '#2f3134', sf, 0, sf.L, y, y + 0.05, 0, -0.04, 'ft');
      fq(Gl, '#33434d', sf, 1.55, 2.05, AF[0] + 0.5, AF[3] + 3.6, -0.05);
      fw(Mt, C.char, sf, 0, sf.L, DECK, APAR + 0.3, 0.25, 0, 'ltk');                                    // its back over the old roof
      quad(Mt, C.char, fr.P(XS1 - XA, AF[0], 0), fr.P(XS1 - XA, AF[0], 0.6), fr.P(XS1 - XA, APAR + 0.3, 0.6), fr.P(XS1 - XA, APAR + 0.3, 0), [-fr.d[0], 0, -fr.d[2]]);
      // curtain wall: 10 columns, spandrels at the floors, a transom in each floor, PV panes high up and to the east
      const g0 = XS1 - XA, g1 = XG1 - XA, nc = 10, cw = (g1 - g0) / nc, yT = 17.4;
      const tz = [AF[0], 3.5, AF[1] - 0.25, AF[1] + 0.15, 7.9, AF[2] - 0.25, AF[2] + 0.15, 12.1, AF[3] - 0.25, AF[3] + 0.15, 16.0, yT];
      for (let i = 0; i < nc; i++) {
        const u0 = g0 + i * cw, u1 = u0 + cw;
        for (let j = 0; j < tz.length - 1; j++) {
          const y0 = tz[j], y1 = tz[j + 1], spand = j === 2 || j === 5 || j === 8;
          let c = spand ? '#22303a' : C.glassN;
          const hi = j === 4 || j === 7 || j === 10;           // upper pane of each floor
          if (!spand && ((hi && i >= 7) || j === 10 || (j === 9 && i >= 8) || (hi && (i === 2 || i === 5)))) c = (i + j) % 2 ? C.pv : C.pv2;
          fq(Gl, c, fr, u0, u1, y0, y1, 0.12);
        }
      }
      for (let i = 0; i <= nc; i++) { const u = g0 + i * cw; fw(Mt, '#4a5056', fr, u - 0.04, u + 0.04, AF[0], yT, 0.12, -0.12, 'flr'); }
      for (const y of tz) fw(Mt, '#4a5056', fr, g0, g1, y - 0.035, y + 0.035, 0.12, -0.1, 'ftb');
      // entrance doors and canopy at the west end of the atrium
      fq(Mt, '#3a3f43', fr, g0 + 0.25, g0 + 0.3, AF[0], 3.5, 0.1); fq(Mt, '#3a3f43', fr, g0 + 2.2, g0 + 2.25, AF[0], 3.5, 0.1);
      fq(Mt, '#3a3f43', fr, g0 + 1.22, g0 + 1.28, AF[0], 3.5, 0.1);
      fw(Mt, '#b8bec2', fr, g0 - 1.6, g0 + 4.0, 4.05, 4.25, 0, -2.1, 'ftblr');
      // limestone above the glass and the solid end
      fw(Sm, C.limeN, fr, g0, XE - XA, yT, APAR, 0, 0, 'f');
      fq(Sm, C.limeN, fr, g0, g1, yT, APAR, 0);
      fq(Sm, C.limeN, fr, g1, XE - XA, -0.3, APAR, 0);
      joints(fr, g1, XE - XA, -0.3, APAR); joints(fr, g0, g1, yT, APAR);
      fw(Sm, C.limeN, fr, g0 - 0.15, g0, AF[0], yT, 0.12, -0.05, 'fl');
      fw(Sm, C.cope, fr, g0, XE - XA + 0.05, APAR, APAR + 0.12, 0.35, -0.04, 'ftbk');
      // three louvred sunshades on diagonal rods
      for (const y of [AF[1] - 0.15, AF[2] - 0.15, AF[3] - 0.15]) {
        const u0 = XS0 - XA - 0.2, u1 = g1 + 0.1, dp = -1.5;
        fw(Mt, C.alu, fr, u0, u1, y - 0.12, y, -0.15, dp, 'ftblr');
        fw(Mt, C.alu, fr, u0, u1, y - 0.12, y, dp + 0.1, dp, 'f');
        for (let k = 1; k < 8; k++) { const dd = -0.15 + (dp + 0.15) * k / 8; fw(Mt, '#b4babf', fr, u0 + 0.05, u1 - 0.05, y - 0.02, y + 0.06, dd + 0.05, dd - 0.05, 'ft'); }
        for (let u = u0 + 0.5; u < u1; u += 3.1) beam(Mt, '#7c8288', fr.P(u, y + 1.6, 0.05), fr.P(u, y, dp + 0.15), 0.04, 0.04);
        for (const u of [u0 + 0.1, u1 - 0.1]) fw(Mt, C.alu, fr, u - 0.05, u + 0.05, y - 0.12, y + 0.05, 0, dp, 'lr');
      }
    }
    // east (Goodwin) face: limestone return, corner glass slot, limestone ground floor, brick with a recess per floor
    {
      const fr = face(XE, ZA, XE, ZN), L = fr.L, gs0 = 1.0, gs1 = 2.85, B0 = 5.2;
      fq(Sm, C.limeN, fr, 0, gs0, -0.3, APAR, 0); joints(fr, 0, gs0, -0.3, APAR, 0.95, 1.0);
      // glass slot
      for (const [y0, y1] of [[AF[0], AF[1] - 0.25], [AF[1] + 0.15, AF[2] - 0.25], [AF[2] + 0.15, AF[3] - 0.25], [AF[3] + 0.15, 17.6]])
        fq(Gl, C.glassN, fr, gs0, gs1, y0, y1, 0.12);
      for (const y of [AF[1] - 0.25, AF[2] - 0.25, AF[3] - 0.25]) fq(Gl, '#22303a', fr, gs0, gs1, y, y + 0.4, 0.12);
      for (const u of [gs0, (gs0 + gs1) / 2, gs1]) fw(Mt, '#4a5056', fr, u - 0.04, u + 0.04, AF[0], 17.6, 0.12, -0.1, 'flr');
      for (const y of [AF[0], AF[1] - 0.25, AF[1] + 0.15, AF[2] - 0.25, AF[2] + 0.15, AF[3] - 0.25, AF[3] + 0.15, 17.6]) fw(Mt, '#4a5056', fr, gs0, gs1, y - 0.035, y + 0.035, 0.12, -0.08, 'ft');
      fq(Sm, C.limeN, fr, gs0, gs1, 17.6, APAR, 0);
      quad(Sm, C.limeN, fr.P(gs0, AF[0], 0), fr.P(gs0, AF[0], 0.12), fr.P(gs0, 17.6, 0.12), fr.P(gs0, 17.6, 0), fr.d);
      quad(Sm, C.limeN, fr.P(gs1, AF[0], 0), fr.P(gs1, AF[0], 0.12), fr.P(gs1, 17.6, 0.12), fr.P(gs1, 17.6, 0), [-fr.d[0], 0, -fr.d[2]]);
      fq(Sm, C.limeN, fr, gs0, gs1, -0.3, AF[0], 0);
      // limestone ground floor with three windows
      const gh = [];
      for (const [a, b] of [[4.0, 7.6], [9.4, 12.2], [14.6, 17.4]]) {
        gh.push({ u0: a, u1: b, y0: 1.3, y1: 4.4, glass: C.glassN, rev: [Sm, C.limeN], D: 0.25 });
        for (const f of [0.5]) fq(Mt, '#4a5056', fr, a + (b - a) * f - 0.04, a + (b - a) * f + 0.04, 1.3, 4.4, 0.22);
        fq(Mt, '#4a5056', fr, a, b, 3.5, 3.57, 0.22);
      }
      wall(Sm, C.limeN, fr, gs1, L, -0.3, B0, gh);
      joints(fr, gs1, L, -0.3, B0);
      // brick upper floors: a deep limestone recess per floor, a wide window at the south end, a narrow one north
      const bh = [];
      for (const f of [1, 2, 3]) bh.push({ u0: 4.2, u1: L - 1.3, y0: AF[f] + 0.75, y1: AF[f] + 3.2, noGlass: true, D: 0.35, rev: [Sm, C.limeN] });
      wall(Bk, C.brickN, fr, gs1, L, B0, APAR, bh);
      for (const f of [1, 2, 3]) {
        const y0 = AF[f] + 0.75, y1 = AF[f] + 3.2, rh = [{ u0: 4.55, u1: 7.75, y0: y0 + 0.25, y1: y1 - 0.25, glass: C.glassN, rev: [Sm, C.limeN], D: 0.12 },
          { u0: L - 2.55, u1: L - 1.65, y0: y0 + 0.25, y1: y1 - 0.25, glass: C.glassN, rev: [Sm, C.limeN], D: 0.12 }];
        const rf = face(...fr.P(4.2, 0, 0.35).filter((_, i) => i !== 1), ...fr.P(L - 1.3, 0, 0.35).filter((_, i) => i !== 1));
        wall(Sm, C.limeN, rf, 0, rf.L, y0, y1, rh.map(h => ({ ...h, u0: h.u0 - 4.2, u1: h.u1 - 4.2 })));
        joints(rf, 0, rf.L, y0, y1, 0.95, 1.6);
        fq(Mt, '#4a5056', rf, 0.35 + 1.6 - 0.04, 0.35 + 1.6 + 0.04, y0 + 0.25, y1 - 0.25, 0.1);
        fw(Sm, C.cope, fr, 4.1, L - 1.2, y0 - 0.1, y0, 0.35, -0.04, 'ft');
      }
      fw(Sm, C.cope, fr, gs1, L + 0.05, APAR, APAR + 0.14, 0.35, -0.05, 'ftbk');
    }
    // north face (parking lot): limestone ground floor, brick, two windows per floor
    {
      const fr = face(XE, ZN, XA + 1.35, ZN), L = fr.L, gh = [], bh = [];
      for (const u of [3.0, 9.5, 16.5]) gh.push({ u0: u - 1.5, u1: u + 1.5, y0: 1.3, y1: 4.2, glass: C.glassN, rev: [Sm, C.limeN] });
      wall(Sm, C.limeN, fr, 0, L, -0.3, 5.2, gh); joints(fr, 0, L, -0.3, 5.2);
      for (const f of [1, 2, 3]) for (const u of [4.0, 12.5, 19.5]) bh.push({ u0: u - 1.2, u1: u + 1.2, y0: AF[f] + 0.9, y1: AF[f] + 3.1, glass: C.glassN, rev: [Bk, C.brickN, C.lime] });
      wall(Bk, C.brickN, fr, 0, L, 5.2, APAR, bh);
      fw(Sm, C.cope, fr, -0.05, L + 0.05, APAR, APAR + 0.14, 0.35, -0.05, 'ftbk');
    }
    // west face over the old roof: limestone with a ribbon of top-floor windows
    {
      const fr = face(XA + 1.35, ZN, XA + 1.35, ZA - 0.6), L = fr.L;
      const h = [{ u0: 1.0, u1: L - 1.0, y0: AF[3] + 0.6, y1: AF[3] + 3.3, glass: C.glassN, rev: [Sm, C.limeN] }];
      wall(Sm, C.limeN, fr, 0, L, DECK - 0.4, APAR, h);
      for (let u = 1.0 + 1.55; u < L - 1.0; u += 1.55) fq(Mt, '#4a5056', fr, u - 0.04, u + 0.04, AF[3] + 0.6, AF[3] + 3.3, 0.2);
      fw(Sm, C.cope, fr, -0.05, L + 0.05, APAR, APAR + 0.14, 0.35, -0.05, 'ftbk');
    }
    // below the old roof: the corner past the old block, and the slot between the two
    for (const [fr, u1] of [[face(XA + 1.35, ZN, XA + 1.35, -20.7), 2.09], [face(XA + 1.35, -20.7, XA, -20.7), 1.35]]) { fq(Sm, C.limeN, fr, 0, u1, -0.3, 5.2, 0); fq(Bk, C.brickN, fr, 0, u1, 5.2, DECK - (u1 > 2 ? 0.4 : 0), 0); }
    // addition roof, inner parapet, louvred penthouse, vents
    {
      const XW = XA + 1.35, AR4 = [[XW, ZA - 0.6], [XS1, ZA - 0.6], [XS1, ZA], [XE, ZA], [XE, ZN], [XW, ZN]];   // (west of XW the old roof goes on)
      slab(Sm, C.roof, kit.offset(AR4, -0.02), AR - 0.3, AR);
      slab(Sm, C.limeN, kit.offset(AR4, -0.03), AR, APAR, [kit.offset(AR4, -0.3)]);
      bx(Mt, '#80868a', 84.3, 94.9, AR, 22.6, -16.4, -9.4);
      bx(Mt, '#6e7377', 84.2, 95.0, 22.6, 22.8, -16.5, -9.3);
      for (let y = AR + 0.5; y < 22.4; y += 0.36) for (const [z0, z1] of [[-9.42, -9.34], [-16.46, -16.38]]) bx(Mt, '#959a9e', 84.4, 94.8, y, y + 0.07, z0, z1);
      for (const [x, z] of [[80, -6], [97, -19], [79, -19]]) bx(Mt, '#a3a7a9', x - 0.6, x + 0.6, AR, AR + 1.1, z - 0.6, z + 0.6);
      cyl(Mt, '#a3a7a9', 0.25, 0.25, 2.4, 98.6, AR, -4.5, 8);
    }
    // raised terrace in front of the addition: retaining wall, railings, steps west and east, grass beds
    {
      const T0 = 58.0, TZ = 2.6, TY = AF[0];
      slab(Sm, C.conc, [[T0, 0], [XA, 0], [XA, ZA], [XE, ZA], [XE, TZ], [T0, TZ]], -0.3, TY);
      const fr = face(66.0, TZ, XE, TZ);
      fq(Sm, C.conc, fr, 0, fr.L, -0.3, TY + 0.1, -0.01);
      fw(Sm, '#d3cfc5', fr, -0.05, fr.L + 0.05, TY + 0.0, TY + 0.12, 0.3, -0.05, 'ftb');
      const ef = face(XE, TZ, XE, ZA); fq(Sm, C.conc, ef, 0, ef.L, -0.3, TY, -0.01);
      // railings along the terrace edge
      const rail = (a, b, y0, len) => {
        const P0 = a, P1 = b;
        beam(Mt, C.rail, [P0[0], y0 + 1.05, P0[2]], [P1[0], y0 + 1.05, P1[2]], 0.05, 0.05);
        beam(Mt, C.rail, [P0[0], y0 + 0.55, P0[2]], [P1[0], y0 + 0.55, P1[2]], 0.03, 0.03);
        const n = Math.max(1, Math.round(len / 1.6));
        for (let i = 0; i <= n; i++) { const t = i / n; cyl(Mt, C.rail, 0.025, 0.025, 1.05, P0[0] + (P1[0] - P0[0]) * t, y0, P0[2] + (P1[2] - P0[2]) * t, 5); }
      };
      rail(fr.P(0.2, 0, 0.15), fr.P(fr.L - 0.3, 0, 0.15), TY, fr.L);
      rail([XE - 0.15, 0, TZ - 0.2], [XE - 0.15, 0, ZA + 0.3], TY, 4.6);
      // west steps up to the terrace (in front of the old block's east end)
      for (let i = 0; i < 5; i++) slab(Sm, '#d0ccc2', [[T0, TZ + 0.38 * i], [66.0, TZ + 0.38 * i], [66.0, TZ + 0.38 * (i + 1)], [T0, TZ + 0.38 * (i + 1)]], -0.3, TY - 0.2 * (i + 1) + 0.02);
      for (const u of [T0 + 0.3, 66.0 - 0.3]) { rail([u, 0, TZ + 1.9], [u, 0, TZ], TY - 0.95, 1.9); }
      // east steps at the Goodwin corner
      for (let i = 0; i < 5; i++) slab(Sm, '#d0ccc2', [[93.6, TZ + 0.38 * i], [XE, TZ + 0.38 * i], [XE, TZ + 0.38 * (i + 1)], [93.6, TZ + 0.38 * (i + 1)]], -0.3, TY - 0.2 * (i + 1) + 0.02);
      // planting beds: mulch with clumps of tall grasses and low shrubs
      slab(Sm, C.mulch, [[66.0, TZ], [93.6, TZ], [93.6, 6.6], [66.0, 6.6]], -0.3, 0.12);
      slab(Sm, C.mulch, [[3.0, 0.2], [40.4, 0.2], [40.4, 3.4], [3.0, 3.4]], -0.3, 0.1);
      slab(Sm, C.mulch, [[48.6, 0.2], [57.6, 0.2], [57.6, 3.4], [48.6, 3.4]], -0.3, 0.1);
      const tuft = (x, z, h, r, col, det = 1) => {   // ornamental grass clump: a fountain of tapered blades, both sides
        const pos = [], nor = [], n = det ? 16 : 9, k = (x * 7.1 + z * 3.3) | 0;
        for (let j = 0; j < n; j++) {
          const a = (j / n) * Math.PI * 2 + hsh(k, j) * 0.7, c = Math.cos(a), sn = Math.sin(a), lean = r * (0.55 + 0.6 * hsh(k + 1, j));
          const hh = h * (0.7 + 0.45 * hsh(k + 2, j)), bw = 0.09 + 0.05 * det, bo = 0.12 * r;
          const b0 = [x + c * bo - sn * bw, 0.1, z + sn * bo + c * bw], b1 = [x + c * bo + sn * bw, 0.1, z + sn * bo - c * bw];
          const tp = [x + c * lean, 0.1 + hh, z + sn * lean], nn = [c * 0.45, 0.85, sn * 0.45];
          for (const v of [b0, b1, tp, b1, b0, tp]) { pos.push(...v); nor.push(...nn); }
        }
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
        addG(Sm, col, g);
      };
      for (let i = 0; i < 26; i++) {
        const x = 67.0 + hsh(i, 1) * 25.5, z = TZ + 0.6 + hsh(i, 2) * 3.4, big = hsh(i, 3) > 0.45;
        tuft(x, z, big ? 1.5 + hsh(i, 4) * 0.6 : 0.8, big ? 0.85 + hsh(i, 10) * 0.3 : 0.6, big ? (hsh(i, 5) > 0.5 ? C.grass : '#b0a574') : C.grassG, big ? 1 : 0);
      }
      for (let i = 0; i < 30; i++) { const x = 3.5 + hsh(i, 6) * 54, z = 0.7 + hsh(i, 7) * 2.3; if (x > 40.6 && x < 48.4) continue; tuft(x, z, 0.6 + hsh(i, 8) * 0.5, 0.55 + hsh(i, 12) * 0.2, hsh(i, 9) > 0.5 ? C.grassG : '#7b7f4c', 0); }
      colBox(T0, XE, 0, TZ, TY + 1.1); colBox(66.0, XE, -0.5, TZ + 0.1, TY + 1.1);
    }
  }

  // ======================================================================================== Wesley United Methodist Church
  // drawn in world coordinates (the outline is square to the grid)
  setXF(0, 0, 0);
  {
    const C = { st: '#bab3a3', stD: '#a69f90', stL: '#c9c3b5', cope: '#c2bcad', slate: '#5d6165', win: '#232830', door: '#3a2c22', spire: '#c4bfb2' };
    const EAVE = 13.0, RIDGE = 19.6, TRID = 18.4;
    const RX0 = 165.9, RX1 = 183.8;                          // roof span (nave and chancel)
    const ZNF = -295.6, ZSF = -251.6;                        // north and south gable walls
    const stain = (k) => ['#252a36', '#2b2632', '#22303a', '#30282a', '#262c2a'][k % 5];
    // plain stone wall with openings (glass tinted like stained glass seen from outside)
    const swall = (fr, u0, u1, y0, y1, holes) => wall(Sm, C.st, fr, u0, u1, y0, y1, holes, 0.3);
    // the coping on a wall top, and the parapet's own back below it
    const capT = (fr, u0, u1, y, dep = 0.6) => { fw(Sm, C.cope, fr, u0 - 0.08, u1 + 0.08, y, y + 0.25, dep, -0.1, 'ftblrk'); fw(Sm, C.st, fr, u0, u1, y - 0.5, y, dep - 0.1, 0, 'k'); };
    // slot window with stone mullion bars every ~1.6 m of height
    function slot(fr, holes, u, w, y0, y1, k) {
      holes.push({ u0: u - w / 2, u1: u + w / 2, y0, y1, glass: stain(k), rev: [Sm, C.stD] });
      for (let y = y0 + 1.7; y < y1 - 0.5; y += 1.7) fw(Sm, C.stD, fr, u - w / 2, u + w / 2, y - 0.05, y + 0.05, 0.3, 0.2, 'ftb');
      fq(Mt, '#2c2f33', fr, u - 0.015, u + 0.015, y0, y1, 0.27);
    }
    // stepped buttress pier standing in front of a wall
    function pier(fr, u0, u1, yTop, proud = 0.7) {
      // (above the parapet it stands free: 0.3 m deep behind the wall's face, with a back)
      fw(Sm, C.st, fr, u0, u1, -0.4, yTop - 1.2, 0.3, -proud, 'flrk');
      fw(Sm, C.st, fr, u0 + 0.12, u1 - 0.12, yTop - 1.2, yTop - 0.35, 0.3, -proud + 0.25, 'flrk');
      fw(Sm, C.cope, fr, u0, u1, yTop - 1.3, yTop - 1.2, 0.3, -proud, 't');
      fw(Sm, C.cope, fr, u0 + 0.04, u1 - 0.04, yTop - 0.35, yTop, 0.32, -proud + 0.21, 'ftlrk');
      fq(Sm, C.stD, fr, (u0 + u1) / 2 - 0.05, (u0 + u1) / 2 + 0.05, 1.0, yTop - 1.4, -proud - 0.005);
    }

    // --- nave west side: three stepped bays, a slot window south of each pier
    const WB = [[168.1, -294.6, -292.5], [166.2, -292.5, -287.6], [165.8, -287.6, -282.7], [165.4, -282.7, -277.8]];
    WB.forEach(([x, za, zb], k) => {
      const fr = face(x, za, x, zb), holes = [];
      if (k > 0) slot(fr, holes, 1.6, 0.95, 1.4, 11.8, k);
      swall(fr, 0, fr.L, -0.4, EAVE, holes);
      capT(fr, 0, fr.L, EAVE);
      if (k > 0) pier(fr, 0, 1.0, EAVE + 1.6, 0.65);
      // return wall to the previous (narrower) bay, facing north
      const xp = k === 0 ? 170.9 : WB[k - 1][0];
      if (xp > x) { const rf = face(xp, za, x, za); swall(rf, 0, rf.L, -0.4, EAVE, []); capT(rf, 0, rf.L, EAVE); }
    });
    { const fr = face(168.1, ZNF, 168.1, -294.6); swall(fr, 0, fr.L, -0.4, EAVE, []); capT(fr, 0, fr.L, EAVE); }   // round the corner to the north gable
    // --- nave east side above the educational wing, and the east bays south of it
    {
      const fr = face(183.8, -282.5, 183.8, -295.6), holes = [];
      for (const [u, k] of [[3.0, 1], [7.4, 2], [11.0, 3]]) slot(fr, holes, u, 0.95, 9.4, 12.2, k);
      swall(fr, 0, fr.L, 6.0, EAVE, holes); capT(fr, 0, fr.L, EAVE);
      const f2 = face(183.3, -276.5, 183.3, -282.5), h2 = []; slot(f2, h2, 3.6, 0.95, 1.4, 11.8, 4);
      swall(f2, 0, f2.L, -0.4, EAVE, h2); capT(f2, 0, f2.L, EAVE); pier(f2, 4.9, 6.0, EAVE + 1.6, 0.65);
      const r2 = face(183.3, -282.5, 186.0, -282.5); swall(r2, 0, r2.L, -0.4, 9.0, []);
    }
    // --- transepts: tall three-light windows under three carved panels, coped gables, corner piers
    for (const s of [-1, 1]) {
      const x = s < 0 ? 162.6 : 185.8, fr = s < 0 ? face(x, -277.8, x, -266.6) : face(x, -266.6, x, -277.8), holes = [], um = fr.L / 2;
      holes.push({ u0: um - 1.6, u1: um + 1.6, y0: 1.4, y1: 11.2, glass: stain(s < 0 ? 0 : 2), rev: [Sm, C.stD], pointed: true });
      swall(fr, 0, fr.L, -0.4, EAVE, holes);
      for (const du of [-0.55, 0.55]) fw(Sm, C.stD, fr, um + du - 0.09, um + du + 0.09, 1.4, 12.6, 0.3, 0.12, 'flr');
      for (let y = 3.0; y < 11; y += 1.9) fw(Sm, C.stD, fr, um - 1.6, um + 1.6, y - 0.05, y + 0.05, 0.3, 0.18, 'ftb');
      for (const du of [-1.15, 0, 1.15]) { fw(Sm, C.stL, fr, um + du - 0.45, um + du + 0.45, 13.6, 14.6, 0, -0.08, 'ftblr'); fq(Sm, C.stD, fr, um + du - 0.25, um + du + 0.25, 13.8, 14.4, -0.085); }
      copedGable(Sm, C.st, fr, -0.1, fr.L + 0.1, EAVE, TRID + 0.15, 0.6, 0.6, false, false, C.cope);
      fw(Sm, C.cope, fr, -0.2, fr.L + 0.2, EAVE - 0.25, EAVE, 0.3, -0.12, 'ftb');
      for (const [u0, u1] of [[-0.5, 1.1], [fr.L - 1.1, fr.L + 0.5]]) {
        fw(Sm, C.st, fr, u0, u1, -0.4, EAVE + 3.4, 0.3, -0.55, 'flrtk');
        for (let k = 0; k < 3; k++) fq(Sm, C.stD, fr, u0 + 0.35 + k * 0.4, u0 + 0.4 + k * 0.4, 2.0, EAVE + 3.0, -0.555);
        fw(Sm, C.cope, fr, u0 + 0.1, u1 - 0.1, EAVE + 3.4, EAVE + 4.3, 0.2, -0.4, 'ftlrk');
      }
      // returns of the transept arm (north and south faces)
      const rn = s < 0 ? face(165.4, -277.8, 162.6, -277.8) : face(185.8, -277.8, 183.3, -277.8);
      swall(rn, 0, rn.L, -0.4, EAVE, []); capT(rn, 0, rn.L, EAVE);
      const rs = s < 0 ? face(162.6, -266.6, 164.0, -266.6) : face(185.2, -266.6, 185.8, -266.6);
      swall(rs, 0, rs.L, -0.4, EAVE, []);
    }
    // --- chancel, vestries, south gable with the tall single-lancet window
    {
      const fw1 = face(164.0, -266.6, 164.0, -258.2), fw2 = face(RX0, -258.2, RX0, ZSF);
      for (const fr of [fw1, fw2]) { swall(fr, 0, fr.L, -0.4, EAVE, []); capT(fr, 0, fr.L, EAVE); }
      // the gutters behind those parapets, up to the nave's roof
      slab(Sm, C.stD, [[164.1, -266.8], [RX0 + 0.3, -266.8], [RX0 + 0.3, -258.3], [164.1, -258.3]], EAVE - 0.45, EAVE - 0.35);
      slab(Sm, C.stD, [[RX1 - 0.3, -266.8], [185.1, -266.8], [185.1, -258.4], [RX1 - 0.3, -258.4]], EAVE - 0.45, EAVE - 0.35);
      const r = face(164.0, -258.2, RX0, -258.2); swall(r, 0, r.L, -0.4, EAVE, []); capT(r, 0, r.L, EAVE);
      const fe1 = face(185.2, -258.3, 185.2, -266.6), fe2 = face(RX1, ZSF, RX1, -258.3), re = face(RX1, -258.3, 185.2, -258.3);
      for (const fr of [fe1, fe2, re]) { const h = []; if (fr === fe1) slot(fr, h, fr.L / 2, 0.95, 1.4, 11.8, 3); swall(fr, 0, fr.L, -0.4, EAVE, h); capT(fr, 0, fr.L, EAVE); }
      // vestry (west), flat roofed
      const v = [[160.8, -265.2], [163.8, -265.2], [163.8, -258.1], [160.8, -258.1]];
      for (const [p, q] of [[v[0], v[3]], [[164.0, -265.2], v[0]], [v[3], [164.0, -258.1]]]) {
        const fr = face(p[0], p[1], q[0], q[1]), h = [];
        if (fr.L > 4) for (const u of [1.8, 4.0, 6.2]) h.push({ u0: u - 0.4, u1: u + 0.4, y0: 1.2, y1: 3.6, glass: stain(1), rev: [Sm, C.stD] });
        swall(fr, 0, fr.L, -0.4, 5.0, h); capT(fr, 0, fr.L, 5.0, 0.4);
      }
      slab(Sm, C.stD, v, 4.7, 4.9);
      // south gable
      const fs = face(RX0, ZSF, RX1, ZSF), um = fs.L / 2, hs = [];
      hs.push({ u0: um - 0.55, u1: um + 0.55, y0: 1.2, y1: 13.6, glass: '#3a3328', rev: [Sm, C.stD], pointed: true });
      swall(fs, 0, fs.L, -0.4, EAVE, hs);
      copedGable(Sm, C.st, fs, -0.1, fs.L + 0.1, EAVE, RIDGE + 0.15, 0.6, 0.6, false, false, C.cope);
      for (const u of [-0.3, fs.L - 0.9]) pier(fs, u, u + 1.2, EAVE + 2.2, 0.6);
    }
    // --- north gable wall behind the tower, and the NW / NE corner piers
    {
      const fr = face(186.0, ZNF, 168.1, ZNF);
      swall(fr, 0, fr.L, -0.4, EAVE, []);
      copedGable(Sm, C.st, face(RX1, ZNF, RX0, ZNF), -0.1, RX1 - RX0 + 0.1, EAVE, RIDGE + 0.15, 0.6, 0.6, false, false, C.cope);
      for (const [x0, x1] of [[167.2, 169.4], [183.2, 186.2]]) {
        const pf = face(x1, ZNF, x0, ZNF);
        // (whole blocks: they stand out past the nave's sides, so their backs show from the south)
        bx(Sm, C.st, x0, x1, -0.4, 16.2, ZNF - 1.0, ZNF + 0.5);
        bx(Sm, C.st, x0 + 0.3, x1 - 0.3, 16.2, 17.4, ZNF - 0.8, ZNF + 0.3);
        bx(Sm, C.cope, x0 + 0.5, x1 - 0.5, 17.4, 17.7, ZNF - 0.7, ZNF + 0.1);
        for (let k = 0; k < 2; k++) fq(Sm, C.stD, pf, 0.7 + k * 0.6, 0.76 + k * 0.6, 2.0, 15.8, -1.005);
      }
    }
    // --- nave and transept roofs (slate), ridge caps
    gableRoof(Sl, C.slate, RX0, RX1, ZNF + 0.3, ZSF - 0.3, EAVE + 0.1, RIDGE, 'z', 0.1, 0.0, 0.2, '#6b665c');
    gableRoof(Sl, C.slate, 162.9, 185.5, -277.5, -266.9, EAVE + 0.1, TRID, 'x', 0.1, 0.0, 0.2, '#6b665c');
    bx(Mt, '#4c5054', (RX0 + RX1) / 2 - 0.12, (RX0 + RX1) / 2 + 0.12, RIDGE - 0.05, RIDGE + 0.12, ZNF + 0.3, ZSF - 0.3);

    // --- the tower: shaft with central piers and channels, a stepped crown with belfry slits, needle spire
    {
      const TX0 = 170.8, TX1 = 177.9, TZ0 = -302.3, TZ1 = -294.7, Y1 = 22.0, Y2 = 27.6, YT = 31.7;
      const faces = [face(TX1, TZ0, TX0, TZ0), face(TX0, TZ0, TX0, TZ1), face(TX0, TZ1, TX1, TZ1), face(TX1, TZ1, TX1, TZ0)];
      faces.forEach((fr, k) => {
        const L = fr.L, um = L / 2;
        fq(Sm, C.st, fr, 0, L, -0.4, Y1, 0);
        // channels either side of the central pier, and near the corners
        for (const u of [um - 1.25, um + 1.1, 0.75, L - 0.9]) fw(Sm, C.stD, fr, u, u + 0.15, 6.5, Y1 - 0.4, 0.12, -0.008, 'f');
        // central pier, rising through the crown
        fw(Sm, C.st, fr, um - 0.8, um + 0.8, 6.0, Y2 + 0.8, 0, -0.35, 'flr');
        fw(Sm, C.st, fr, um - 0.55, um + 0.55, Y2 + 0.8, YT - 0.6, 0.8, -0.2, 'flr');
        fw(Sm, C.cope, fr, um - 0.8, um + 0.8, Y2 + 0.7, Y2 + 0.8, 0.8, -0.35, 't');
        fw(Sm, C.cope, fr, um - 0.6, um + 0.6, YT - 0.6, YT - 0.35, 0.8, -0.25, 'ftlr');
        fq(Sm, C.stD, fr, um - 0.06, um + 0.06, 6.4, YT - 1.0, -0.36);
        // top of the shaft: a cap, the corner steps
        fw(Sm, C.cope, fr, -0.05, L + 0.05, Y1, Y1 + 0.18, 0.9, -0.05, 'ftb');
        // crown stage (set in 0.8 m): stepped corner piers and two belfry slits per face
        const cf = face(...fr.P(0.8, 0, 0.8).filter((_, i) => i !== 1), ...fr.P(L - 0.8, 0, 0.8).filter((_, i) => i !== 1)), CL = cf.L, cm = CL / 2;
        const hs = [{ u0: cm - 1.55, u1: cm - 1.05, y0: Y1 + 1.0, y1: Y2 - 0.6, glass: '#1c1f22', rev: [Sm, C.stD], D: 0.35 },
          { u0: cm + 1.05, u1: cm + 1.55, y0: Y1 + 1.0, y1: Y2 - 0.6, glass: '#1c1f22', rev: [Sm, C.stD], D: 0.35 }];
        wall(Sm, C.st, cf, 0, CL, Y1, Y2, hs);
        for (const h of hs) for (let y = h.y0 + 0.4; y < h.y1; y += 0.45) fw(Mt, '#3d4044', cf, h.u0, h.u1, y, y + 0.06, 0.3, 0.2, 'ft');
        for (const [a, b, top] of [[0, 0.75, Y1 + 2.6], [CL - 0.75, CL, Y1 + 2.6], [0.75, 1.15, Y1 + 4.4], [CL - 1.15, CL - 0.75, Y1 + 4.4]]) {
          fw(Sm, C.st, cf, a, b, Y1, top, 0, -0.3, 'flrt');
          fw(Sm, C.cope, cf, a + 0.05, b - 0.05, top, top + 0.15, 0, -0.25, 't');
        }
        fw(Sm, C.cope, cf, -0.05, CL + 0.05, Y2, Y2 + 0.15, 0.95, -0.05, 'ftb');
        // top stage (set in a further 0.9 m) up to YT
        const tf = face(...cf.P(0.9, 0, 0.9).filter((_, i) => i !== 1), ...cf.P(CL - 0.9, 0, 0.9).filter((_, i) => i !== 1));
        fq(Sm, C.st, tf, 0, tf.L, Y2, YT, 0);
        for (const [a, b, top] of [[0, 0.5, Y2 + 2.3], [tf.L - 0.5, tf.L, Y2 + 2.3]]) { fw(Sm, C.st, tf, a, b, Y2, top, 0, -0.25, 'flrt'); }
        fq(Sm, C.stD, tf, tf.L / 2 - 1.0, tf.L / 2 - 0.82, Y2 + 0.6, YT - 0.9, -0.005);
        fq(Sm, C.stD, tf, tf.L / 2 + 0.82, tf.L / 2 + 1.0, Y2 + 0.6, YT - 0.9, -0.005);
        // the tower's foot: a recessed panel low on the north and west faces
        if (k < 2) fw(Sm, C.stD, fr, um + 1.3, L - 1.05, 6.6, 9.8, 0.15, 0.0, 'f');
      });
      // caps of the stages
      const cx = (TX0 + TX1) / 2, cz = (TZ0 + TZ1) / 2;
      bx(Sm, C.cope, TX0 + 1.7, TX1 - 1.7, YT - 0.1, YT + 0.25, TZ0 + 1.7, TZ1 - 1.7);
      // spire base (square with a collar), octagonal needle, cross
      bx(Sm, C.spire, cx - 1.3, cx + 1.3, YT + 0.25, YT + 1.6, cz - 1.3, cz + 1.3);
      bx(Sm, C.cope, cx - 1.45, cx + 1.45, YT + 1.6, YT + 1.85, cz - 1.45, cz + 1.45);
      const sp = new THREE.CylinderGeometry(0.03, 1.12, 24.4, 8, 3, true); sp.rotateY(Math.PI / 8); sp.translate(cx, YT + 1.85 + 12.2, cz); addG(Sm, C.spire, sp);
      const sb = new THREE.CylinderGeometry(1.12, 1.2, 0.6, 8, 1, true); sb.rotateY(Math.PI / 8); sb.translate(cx, YT + 1.85 + 0.3 - 0.3, cz); addG(Sm, C.cope, sb);
      const yTop = YT + 1.85 + 24.4;
      bx(Mt, '#b8a46a', cx - 0.05, cx + 0.05, yTop - 0.2, yTop + 1.3, cz - 0.05, cz + 0.05);
      bx(Mt, '#b8a46a', cx - 0.38, cx + 0.38, yTop + 0.75, yTop + 0.85, cz - 0.05, cz + 0.05);
      kit.collideBox(cx, cz, TX1 - TX0, TZ1 - TZ0, 0, YT);
    }
    // --- arched entrance porch in front of the tower, and the flat narthex block beside it
    {
      const PX0 = 170.2, PX1 = 178.6, PZ0 = -306.6, PZ1 = -302.3, PH = 6.3;
      const fr = face(PX1, PZ0, PX0, PZ0), um = fr.L / 2;
      const ah = { u0: um - 1.55, u1: um + 1.55, y0: 0.15, y1: 3.4, noGlass: true, D: 1.1, rev: [Sm, C.stD], pointed: true };
      swall(fr, 0, fr.L, -0.4, PH, [ah]);
      flat(Mt, C.door, fr, holePts({ ...ah, u0: ah.u0 + 0.02, u1: ah.u1 - 0.02 }), 1.08);
      fq(Mt, '#5b4a3a', fr, um - 0.03, um + 0.03, 0.15, 3.4, 1.06);
      // moulded arch rings
      for (const [r0, r1, pr] of [[1.55, 1.85, 0.1], [1.85, 2.05, 0.18]]) {
        const pts = [], seg = 10;
        for (let i = 0; i <= seg; i++) { const t = i / seg * Math.PI; pts.push([um + Math.cos(t) * r1, 3.4 + Math.pow(Math.sin(t), 0.75) * r1 * 1.25]); }
        for (let i = seg; i >= 0; i--) { const t = i / seg * Math.PI; pts.push([um + Math.cos(t) * r0, 3.4 + Math.pow(Math.sin(t), 0.75) * r0 * 1.25]); }
        flat(Sm, C.stL, fr, pts, -pr);
        fw(Sm, C.stL, fr, um - r1, um - r0, 0.15, 3.4, 0, -pr, 'flr'); fw(Sm, C.stL, fr, um + r0, um + r1, 0.15, 3.4, 0, -pr, 'flr');
      }
      fw(Sm, C.stD, fr, um - 2.6, um + 2.6, PH - 0.95, PH - 0.55, 0.05, 0, 'f');            // inscription band
      capT(fr, 0, fr.L, PH, 0.5);
      for (const [p, q] of [[[PX1, PZ1], [PX1, PZ0]], [[PX0, PZ0], [PX0, PZ1]]]) { const f = face(p[0], p[1], q[0], q[1]); swall(f, 0, f.L, -0.4, PH, []); capT(f, 0, f.L, PH, 0.5); }
      slab(Sm, C.stD, [[PX0, PZ0], [PX1, PZ0], [PX1, PZ1], [PX0, PZ1]], PH - 0.3, PH - 0.05);
      // WELCOME / STUDENTS banners on poles either side of the arch
      for (const s of [-1, 1]) {
        const u = um + s * 2.75;
        fw(Mt, '#e9e7df', fr, u - 0.36, u + 0.36, 1.2, 4.6, -0.12, -0.15, 'f');
        for (let k = 0; k < 7; k++) fw(Mt, '#2f3a4e', fr, u - 0.08, u + 0.08, 1.45 + k * 0.45, 1.75 + k * 0.45, -0.15, -0.155, 'f');
        fw(Mt, '#4a4c4f', fr, u - 0.45, u + 0.45, 4.6, 4.66, -0.08, -0.2, 'ft');
      }
      // steps
      for (let i = 0; i < 3; i++) slab(Sm, C.stL, [[PX0 + 0.8, PZ0 - 0.4 * (i + 1)], [PX1 - 0.8, PZ0 - 0.4 * (i + 1)], [PX1 - 0.8, PZ0], [PX0 + 0.8, PZ0]], -0.4, 0.45 - 0.15 * i);
      kit.collideBox((PX0 + PX1) / 2, (PZ0 + PZ1) / 2, PX1 - PX0, PZ1 - PZ0, 0, PH);
      // narthex block west of the tower
      const N0 = 166.4, NZ0 = -301.4, NH = 6.0;
      for (const [p, q] of [[[170.8, NZ0], [N0, NZ0]], [[N0, NZ0], [N0, -294.6]]]) {
        const f = face(p[0], p[1], q[0], q[1]); swall(f, 0, f.L, -0.4, NH, []); capT(f, 0, f.L, NH, 0.5);
        fw(Sm, C.stL, f, 0.3, f.L - 0.3, NH - 1.3, NH - 1.15, 0, -0.06, 'ft');
      }
      slab(Sm, C.stD, [[N0, NZ0], [170.8, NZ0], [170.8, -294.6], [N0, -294.6]], NH - 0.3, NH - 0.05);
      kit.collideBox((N0 + 170.8) / 2, (NZ0 - 294.6) / 2, 170.8 - N0, -294.6 - NZ0, 0, NH);
      // low terrace wall and evergreen hedges along the front
      bx(Sm, C.stL, 163.0, 166.4, -0.4, 0.9, -303.5, -303.2);
      // a clipped evergreen mass: overlapping leaf-card shrubs filling the ellipse sx by sz, sy tall
      const hedge = (x, z, sx, sy, sz) => {
        const along = sx >= sz, L = along ? sx : sz, W = along ? sz : sx, n = Math.max(1, Math.round(L / 0.75));
        for (let k = 0; k < n; k++) {
          const t = n === 1 ? 0 : -1 + 2 * (k + 0.5) / n, o = t * L * 0.85, f = Math.sqrt(Math.max(0.35, 1 - t * t));
          kit.shrub(along ? x + o : x, 0, along ? z : z + o, sy * 1.5 * f, W * 1.7 * f + 0.2, [0.8, 0.9, 0.84]);
        }
      };
      hedge(168.6, -303.6, 1.6, 0.9, 0.9); hedge(181.2, -303.4, 2.2, 1.1, 1.3); hedge(185.0, -302.6, 1.5, 0.9, 1.0); hedge(163.6, -296.5, 1.0, 0.8, 2.6);
    }
    // --- educational wing: two storeys of limestone with a flat roof, running east to the Foundation
    {
      const EX0 = 186.0, EX1 = 225.9, EZ0 = -295.4, EZ1 = -282.8, EH = 8.6;
      const fn = face(EX1, EZ0, EX0, EZ0), hn = [];
      for (let k = 0; k < 9; k++) { const u = 3.0 + k * 3.55; if (u > fn.L - 1.5) break; for (const [y0, y1] of [[1.1, 3.3], [4.8, 7.0]]) hn.push({ u0: u - 0.85, u1: u + 0.85, y0, y1, glass: '#39434a', rev: [Sm, C.stD] }); }
      swall(fn, 0, fn.L, -0.4, EH, hn);
      for (const h of hn) { fq(Mt, '#4b4e50', fn, (h.u0 + h.u1) / 2 - 0.03, (h.u0 + h.u1) / 2 + 0.03, h.y0, h.y1, 0.27); fw(Sm, C.stL, fn, h.u0 - 0.05, h.u1 + 0.05, h.y0 - 0.1, h.y0, 0, -0.06, 'ft'); }
      const fs = face(EX0, EZ1, EX1, EZ1), hs = [];
      for (let k = 0; k < 10; k++) { const u = 2.5 + k * 3.7; if (u > fs.L - 1.5) break; for (const [y0, y1] of [[1.1, 3.3], [4.8, 7.0]]) hs.push({ u0: u - 0.85, u1: u + 0.85, y0, y1, glass: '#39434a', rev: [Sm, C.stD] }); }
      swall(fs, 0, fs.L, -0.4, EH, hs);
      // the east end, beside the Foundation's court
      const fe = face(EX1, EZ1, EX1, EZ0), he = [];
      for (const u of [3.2, 6.3, 9.4]) for (const [y0, y1] of [[1.1, 3.3], [4.8, 7.0]]) he.push({ u0: u - 0.85, u1: u + 0.85, y0, y1, glass: '#39434a', rev: [Sm, C.stD] });
      swall(fe, 0, fe.L, -0.4, EH, he);
      for (const f of [fn, fs, fe]) { capT(f, 0, f.L, EH, 0.4); fw(Sm, C.stL, f, -0.05, f.L + 0.05, -0.4, 0.6, 0, -0.06, 'ft'); }
      slab(Sm, '#7d7a74', [[EX0 + 0.1, EZ0 + 0.1], [EX1 - 0.1, EZ0 + 0.1], [EX1 - 0.1, EZ1 - 0.1], [EX0 + 0.1, EZ1 - 0.1]], EH - 0.4, EH - 0.15);
      bx(Mt, '#9da1a3', 200, 203.4, EH - 0.15, EH + 1.3, -291, -288.6);
      // north door into the wing, under a flat canopy
      fw(Sm, C.stL, fn, fn.L - 3.2, fn.L - 0.8, 0, 3.0, 0.3, -0.05, 'f'); doorway(fn, fn.L - 2.0, -0.07, { w: 1.8, h: 2.5, y0: 0.1, wood: true }, C.door);
    }
    // downpipes
    for (const [x, z] of [[165.45, -287.75], [165.05, -282.85], [183.75, -282.6]]) cyl(Mt, '#3b3e40', 0.07, 0.07, EAVE, x, 0, z, 6);
  }

  // ======================================================================================== Wesley Foundation
  // Local frame: x along Green Street (east), z south; origin at the north-west corner of the main range.
  setXF(225.6, -314.3, 0.014);
  {
    const C = { st: '#bfb7a6', stD: '#aaa292', tr: '#cdc6b6', cope: '#c8c1b1', slate: '#6d7276', slateD: '#62676b', win: '#2a3135', door: '#3e2d20', pipe: '#26282a' };
    const E2 = 8.0;
    const swall = (fr, u0, u1, y0, y1, holes) => wall(Ls, C.st, fr, u0, u1, y0, y1, holes, 0.25);
    // stone-mullioned window: surround proud of the wall, mullions, a transom, hood mould over the head
    function twin(fr, holes, u, w, y0, y1, lights = 2, transom = true, hood = true, tudor = false) {
      const h = { u0: u - w / 2, u1: u + w / 2, y0, y1, glass: C.win, rev: [Ls, C.stD, C.tr], tudor };
      holes.push(h);
      const s = 0.14;
      fw(Ls, C.tr, fr, h.u0 - s, h.u0, y0, y1, 0, -0.06, 'flr'); fw(Ls, C.tr, fr, h.u1, h.u1 + s, y0, y1, 0, -0.06, 'flr');
      fw(Ls, C.tr, fr, h.u0 - s, h.u1 + s, y0 - 0.16, y0, 0, -0.09, 'ftlr');
      if (!tudor) fw(Ls, C.tr, fr, h.u0 - s, h.u1 + s, y1, y1 + 0.14, 0, -0.06, 'flr');
      for (let i = 1; i < lights; i++) { const uu = h.u0 + w * i / lights; fw(Ls, C.tr, fr, uu - 0.07, uu + 0.07, y0, y1, 0.2, 0.0, 'flr'); }
      if (transom && y1 - y0 > 1.8) { const yt = y0 + (y1 - y0) * 0.68; fw(Ls, C.tr, fr, h.u0, h.u1, yt - 0.06, yt + 0.06, 0.2, 0.0, 'ftb'); }
      // leading: a couple of fine bars per light
      for (let i = 0; i < lights; i++) { const a = h.u0 + w * i / lights, b = a + w / lights; for (const f of [0.33, 0.66]) fq(Mt, '#4a4c4c', fr, a + 0.07, b - 0.07, y0 + (y1 - y0) * f - 0.012, y0 + (y1 - y0) * f + 0.012, 0.22); }
      if (hood) {
        const yh = y1 + (tudor ? w * 0.21 + 0.2 : 0.2);
        fw(Ls, C.tr, fr, h.u0 - 0.3, h.u1 + 0.3, yh, yh + 0.16, 0, -0.13, 'ftblr');
        for (const uu of [h.u0 - 0.3, h.u1 + 0.13]) fw(Ls, C.tr, fr, uu, uu + 0.17, yh - 0.42, yh, 0, -0.13, 'fblr');
      }
      return h;
    }
    const base = (fr, u0 = -0.05, u1 = fr.L + 0.05) => fw(Ls, C.stD, fr, u0, u1, -0.4, 0.7, 0, -0.1, 'ft');
    const eaveBand = (fr, y = E2, u0 = -0.15, u1 = fr.L + 0.15) => fw(Ls, C.tr, fr, u0, u1, y - 0.28, y, 0.2, -0.16, 'ftb');
    // a two-storey range face: windows per floor at the given u's
    function range(fr, us, w, top = E2, opts = {}) {
      const holes = [];
      for (const u of us) {
        twin(fr, holes, u, w, 1.0, opts.g1 || 3.4, opts.l1 || 2, true, true);
        if (!opts.noUpper) twin(fr, holes, u, w * (opts.wu || 0.85), 4.6, opts.g2 || 6.6, opts.l2 || 2, false, true);
      }
      if (opts.extra) opts.extra(holes);
      swall(fr, 0, fr.L, -0.4, top, holes); base(fr); eaveBand(fr, top);
      return holes;
    }

    // --- west wing: gable on Green Street (3-light window below, 2-light above, a small attic light)
    const WX0 = -12.8, WZ0 = -14.0, WE = 7.6, WR = 13.9;
    {
      const fr = face(0, WZ0, WX0, WZ0), holes = [], um = fr.L / 2;
      twin(fr, holes, um, 2.7, 1.0, 3.6, 3); twin(fr, holes, um, 1.9, 4.7, 6.8, 2, false); twin(fr, holes, um, 0.9, 9.0, 10.4, 1, false, true);
      swall(fr, 0, fr.L, -0.4, WE, holes); base(fr);
      copedGable(Ls, C.st, fr, -0.15, fr.L + 0.15, WE, WR, 0.5, 0.55, true, true, C.cope);
      fw(Ls, C.tr, fr, -0.15, fr.L + 0.15, WE - 0.28, WE, 0.2, -0.14, 'ftb');
      for (const u of [0.0, fr.L - 0.0]) fw(Ls, C.st, fr, u - 0.35, u + 0.35, -0.4, WE - 0.3, 0, -0.35, 'flr');   // corner buttresses
    }
    range(face(WX0, WZ0, WX0, -9.38), [2.3], 1.6, WE);
    range(face(0, 0, 0, WZ0), [3.4, 10.4], 1.7, WE);
    // low annex west of the wing
    {
      const fa = face(-20.87, -9.39, -20.86, -2.89), fn = face(WX0, -9.38, -20.87, -9.39), fs = face(-20.86, -2.89, -8.86, -2.92);
      for (const [fr, us] of [[fa, [3.25]], [fn, [4.0]], [fs, [3.0, 9.0]]]) { const h = []; for (const u of us) twin(fr, h, u, 1.6, 1.0, 3.2, 2); swall(fr, 0, fr.L, -0.4, 4.6, h); base(fr); eaveBand(fr, 4.6); }
      copedGable(Ls, C.st, fa, -0.1, fa.L + 0.1, 4.6, 8.0, 0.4, 0.5, true, false, C.cope);
      gableRoof(Sl, C.slate, -20.87, -10.5, -9.39, -2.9, 4.6, 8.0, 'x', 0.25, 0.0, 0.18);
    }
    // west wing, south part, along the church lawn
    range(face(-8.86, -2.92, -8.77, 19.08), [3.0, 8.5, 14.0, 19.0], 1.7, WE);
    range(face(0.03, 19.1, 0.03, 12.3), [3.4], 1.6, WE);
    gableRoof(Sl, C.slate, WX0, 0, WZ0, -2.9, WE, WR, 'z', 0.3, 0.0);
    gableRoof(Sl, C.slate, -8.82, 0.03, -2.9, 19.1, WE, 13.0, 'z', 0.3, 0.0);
    copedGable(Ls, C.st, face(-8.77, 19.08, 0.03, 19.1), -0.1, 8.9, WE, 13.0, 0.45, 0.5, true, true, C.cope);
    { const f = face(WX0, -2.9, 0, -2.9); tri(Ls, C.st, f.P(0, WE), f.P(f.L, WE), f.P(f.L / 2, WR), f.n); }

    // --- main range on the court: ground-floor windows with transoms, three above; slate roof with a chimney
    range(face(28.6, 0, 0, 0), [5.0, 10.8, 16.6, 22.4], 2.1, E2, { wu: 0.8, extra: () => {} });
    range(face(0, 12.3, 28.55, 12.25), [4.0, 9.5, 15.0, 20.5, 25.5], 1.8, E2);
    gableRoof(Sl, C.slate, -4.4, 34.45, 0, 12.3, E2, 13.0, 'x', 0.3, 0.0);
    bx(Ls, C.st, 21.8, 23.2, 9.5, 15.6, 2.2, 3.2); bx(Ls, C.cope, 21.65, 23.35, 15.6, 15.85, 2.05, 3.35);
    for (const dx of [-0.35, 0.35]) cyl(Sm, '#7d6a5a', 0.14, 0.14, 0.5, 22.5 + dx, 15.85, 2.7, 6);
    bx(Ls, C.st, 7.6, 8.8, 9.0, 15.6, 9.0, 10.0); bx(Ls, C.cope, 7.45, 8.95, 15.6, 15.85, 8.85, 10.15);
    for (const [x, z] of [[12.5, 10.4], [15.4, 10.4]]) { cyl(Mt, '#a7aaab', 0.6, 0.6, 0.9, x, 9.6, z, 10); }

    // --- east wing on Goodwin Avenue (the photographed front, seen from across Goodwin): from the south, a gabled bay
    // (three-light window below, two above), the recessed two-storey range under the main roof, the Etc gable with its
    // Tudor door, lantern and sign, and the canted oriel under its own gable; on Green a small gabled bay and the wing's
    // north gable
    const EX0 = 28.6, EX1 = 40.3, ERX = 38.4, EZN = -10.5, EZS = 20.27, ER = 15.0, EMX = (EX0 + ERX) / 2;
    range(face(EX0, EZN, EX0, 0), [3.0, 8.6], 1.7, E2);
    range(face(EX0, 12.25, EX0, EZS), [4.0], 1.6, E2);
    {
      // Green Street end: the projecting bay and the set-back wall, the wing's north gable
      const fr = face(34.78, -12.5, EX0, -12.5), holes = [], um = fr.L / 2;
      twin(fr, holes, um, 1.9, 1.0, 3.5, 2); twin(fr, holes, um, 1.6, 4.6, 6.8, 2, false); twin(fr, holes, um, 0.7, 9.0, 10.2, 1, false, false);
      swall(fr, 0, fr.L, -0.4, E2, holes); base(fr);
      copedGable(Ls, C.st, fr, -0.15, fr.L + 0.15, E2, 12.4, 0.45, 0.5, true, true, C.cope);
      fw(Ls, C.tr, fr, -0.15, fr.L + 0.15, E2 - 0.28, E2, 0.2, -0.14, 'ftb');
      gableRoof(Sl, C.slateD, EX0 - 0.15, 34.93, -12.5, -10.45, E2, 12.4, 'z', 0.3, 0.0);
      for (const rf of [face(34.78, -10.5, 34.78, -12.5), face(EX0, -12.5, EX0, -10.5)]) { swall(rf, 0, rf.L, -0.4, E2, []); base(rf); }   // the bay's sides
      const f2 = face(EX1, EZN, 34.78, EZN), h2 = [];
      twin(f2, h2, f2.L / 2, 1.6, 1.0, 3.4, 2); twin(f2, h2, f2.L / 2, 1.4, 4.6, 6.7, 2, false);
      swall(f2, 0, f2.L, -0.4, E2, h2); base(f2); eaveBand(f2);
      const fn = face(ERX, EZN, EX0, EZN);
      copedGable(Ls, C.st, fn, -0.15, fn.L + 0.15, E2, ER, 0.5, 0.55, true, true, C.cope);
    }
    {
      // Goodwin front, north part: the Etc gable (south half) and the oriel bay (north half), each under a cross gable
      const fr = face(EX1, 0.26, EX1, EZN), L = fr.L, US = 5.3, holes = [];
      const ue = US / 2;
      const dh = { u0: ue - 0.8, u1: ue + 0.8, y0: 0.15, y1: 2.35, noGlass: true, D: 0.45, rev: [Ls, C.tr], tudor: true }; holes.push(dh);
      twin(fr, holes, ue, 1.5, 3.9, 6.9, 2, true, true);
      twin(fr, holes, ue, 0.7, 9.0, 10.2, 1, false, false);
      const uo = (US + L) / 2;
      twin(fr, holes, uo, 0.8, 9.2, 10.5, 1, false, false);
      swall(fr, 0, L, -0.4, E2, holes); base(fr);
      flat(Mt, C.door, fr, holePts({ ...dh, u0: dh.u0 + 0.02, u1: dh.u1 - 0.02 }), 0.43);
      fw(Ls, C.tr, fr, ue - 1.05, ue + 1.05, 0.15, 3.15, 0, -0.08, 'flr');
      fw(Ls, C.tr, fr, ue - 1.05, ue + 1.05, 2.95, 3.25, 0, -0.14, 'ftblr');
      copedGable(Ls, C.st, fr, -0.15, US, E2, 12.6, 0.45, 0.5, true, true, C.cope);
      copedGable(Ls, C.st, fr, US, L + 0.15, E2, 13.0, 0.45, 0.5, true, true, C.cope);
      fw(Ls, C.tr, fr, -0.15, L + 0.15, E2 - 0.28, E2, 0.2, -0.14, 'ftb');
      gableRoof(Sl, C.slateD, EMX, EX1, 0.26 - US, 0.26, E2, 12.6, 'x', 0.15, 0.0);
      gableRoof(Sl, C.slate, EMX, EX1, EZN + 0.05, 0.26 - US, E2, 13.0, 'x', 0.1, 0.0);
      // lantern on a bracket and the hanging yellow Etc sign
      const lp = fr.P(ue - 1.35, 3.6, -0.5);
      beam(Mt, '#1f2021', fr.P(ue - 1.35, 3.9, 0), fr.P(ue - 1.35, 3.9, -0.6), 0.04, 0.04);
      bx(Mt, '#1f2021', lp[0] - 0.13, lp[0] + 0.13, lp[1] - 0.35, lp[1] + 0.05, lp[2] - 0.13, lp[2] + 0.13); kit.lamp(lp[0], lp[1] - 0.15, lp[2], 0.26, 16);
      fw(Mt, '#e3c24a', fr, ue - 0.75, ue + 0.35, 2.55, 3.2, -0.14, -0.18, 'ftblr');
      fw(Mt, '#2a2622', fr, ue - 0.57, ue + 0.17, 2.7, 3.02, -0.185, -0.19, 'f');
      // the oriel: three canted faces, two storeys, a crenellated parapet, a lead flat
      const oc = uo, ow = 3.0, od = 1.25, k = 0.42;
      const pts = [[oc - ow / 2 - od * k, 0], [oc - ow / 2, -od], [oc + ow / 2, -od], [oc + ow / 2 + od * k, 0]];
      for (let i = 0; i < 3; i++) {
        const a = fr.P(pts[i][0], 0, pts[i][1]), b = fr.P(pts[i + 1][0], 0, pts[i + 1][1]);
        const of = face(a[0], a[2], b[0], b[2]), oh = [], OL = of.L, n = OL > 2.2 ? 3 : 1;
        twin(of, oh, OL / 2, OL - 0.45, 1.2, 3.5, n, false, false);
        twin(of, oh, OL / 2, OL - 0.45, 4.5, 6.9, n, true, false);
        swall(of, 0, OL, -0.4, 8.2, oh); base(of);
        fw(Ls, C.tr, of, -0.05, OL + 0.05, 3.85, 4.15, 0, -0.12, 'ftb');
        fw(Ls, C.tr, of, -0.05, OL + 0.05, 7.2, 7.5, 0, -0.15, 'ftb');
        for (let u = 0.2; u < OL - 0.2; u += 0.7) fw(Ls, C.cope, of, u, Math.min(OL - 0.05, u + 0.4), 8.2, 8.6, 0.3, -0.04, 'ftlr');
        fw(Ls, C.cope, of, -0.05, OL + 0.05, 8.1, 8.2, 0.3, -0.05, 't');
      }
      slab(Mt, '#5d6062', pts.map(([u, d]) => { const p = fr.P(u, 0, d); return [p[0], p[2]]; }), 7.9, 8.05);
      for (const u of [US - 0.1]) { const p = fr.P(u, 0, -0.08); cyl(Mt, C.pipe, 0.06, 0.06, E2 - 0.3, p[0], 0, p[2], 6); }
    }
    {
      // recessed middle range: four tall transomed windows below, three above, under the main roof
      const fr = face(38.2, 11.84, 38.2, 0.23), holes = [];
      for (const u of [1.6, 4.4, 7.2, 10.0]) twin(fr, holes, u, 1.9, 1.0, 3.7, 2, true, true);
      for (const u of [2.9, 5.8, 8.7]) twin(fr, holes, u, 1.4, 4.7, 6.8, 2, false, true);
      swall(fr, 0, fr.L, -0.4, E2, holes); base(fr); eaveBand(fr);
      for (const [p, q] of [[[38.2, 0.23], [EX1, 0.26]], [[40.64, 11.87], [38.2, 11.84]], [[ERX, 18.06], [40.64, 18.07]], [[ERX, EZS], [ERX, 18.06]]]) {
        const f = face(p[0], p[1], q[0], q[1]); swall(f, 0, f.L, -0.4, E2, []); base(f); eaveBand(f);
      }
      // southern gabled bay: three-light window below, two above, an attic light
      const fb = face(40.64, 18.07, 40.64, 11.87), hb = [], ub = fb.L / 2;
      twin(fb, hb, ub, 2.4, 1.0, 3.6, 3); twin(fb, hb, ub, 1.6, 4.7, 6.8, 2, false); twin(fb, hb, ub, 0.7, 9.1, 10.3, 1, false, false);
      swall(fb, 0, fb.L, -0.4, E2, hb); base(fb);
      copedGable(Ls, C.st, fb, -0.15, fb.L + 0.15, E2, 13.0, 0.45, 0.5, true, true, C.cope);
      fw(Ls, C.tr, fb, -0.15, fb.L + 0.15, E2 - 0.28, E2, 0.2, -0.14, 'ftb');
      gableRoof(Sl, C.slate, EMX, 40.64, 11.92, 18.02, E2, 13.0, 'x', 0.15, 0.0);
      // south gable to the garden and parking
      const fs = face(EX0, EZS, ERX, EZS), hs = [], um = fs.L / 2;
      twin(fs, hs, um - 2.3, 1.6, 1.0, 3.4, 2); twin(fs, hs, um + 2.3, 1.6, 1.0, 3.4, 2);
      twin(fs, hs, um, 2.4, 4.6, 6.8, 3, false); twin(fs, hs, um, 0.8, 9.2, 10.6, 1, false, false);
      swall(fs, 0, fs.L, -0.4, E2, hs); base(fs);
      copedGable(Ls, C.st, fs, -0.15, fs.L + 0.15, E2, ER, 0.5, 0.55, true, true, C.cope);
      fw(Ls, C.tr, fs, -0.15, fs.L + 0.15, E2 - 0.28, E2, 0.2, -0.14, 'ftb');
      gableRoof(Sl, C.slate, EX0, ERX, EZN, EZS - 0.05, E2, ER, 'z', 0.3, 0.0);
      // chimney between the middle range and the Etc gable, downpipes
      bx(Ls, C.st, 36.2, 37.4, 9.0, 16.4, 1.0, 2.0); bx(Ls, C.cope, 36.05, 37.55, 16.4, 16.65, 0.85, 2.15);
      for (const dx of [-0.3, 0.3]) cyl(Sm, '#7d6a5a', 0.14, 0.14, 0.5, 36.8 + dx, 16.65, 1.5, 6);
      for (const [x, z] of [[28.4, -12.6], [34.9, -10.6], [38.05, 11.7], [40.45, 0.4]]) cyl(Mt, C.pipe, 0.06, 0.06, E2 - 0.3, x, 0, z, 6);
    }
    // the court: a flagstone walk to Green Street and a little lawn
    slab(Sm, '#a7a196', [[12.0, -14.6], [15.0, -14.6], [15.0, -0.2], [12.0, -0.2]], -0.3, 0.08);
  }

  // ---------------------------------------------------------------- materials and meshes
  const mats = [
    [Bk, kit.material({ color: '#ffffff', kind: 0, vertexColors: true })],
    [Ls, kit.material({ color: '#ffffff', kind: 1, vertexColors: true })],
    [Sm, kit.material({ color: '#ffffff', kind: 2, rough: 0.84, vertexColors: true })],
    [Gl, kit.material({ color: '#ffffff', kind: 4, vertexColors: true })],
    [Mt, kit.material({ color: '#ffffff', kind: 5, rough: 0.5, metal: 0.35, vertexColors: true })],
    [Sl, kit.material({ color: '#ffffff', kind: 6, rough: 0.72, vertexColors: true })],
  ];
  const fin = (M) => {
    for (const [col, T] of M.t) {
      if (!T.length) continue;
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(T, 3)); g.computeVertexNormals();
      kit.tint(g, col); M.g.push(g);
    }
    for (const g of M.g) if (!g.attributes.normal) g.computeVertexNormals();
    return M.g;
  };
  const group = new THREE.Group();
  for (const [M, mat] of mats) { const gs = fin(M); if (gs.length) group.add(kit.merge(gs, mat)); }
  return { object: group };
}
