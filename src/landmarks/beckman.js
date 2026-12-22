// Beckman Institute for Advanced Science and Technology (Smith, Hinchman & Grylls, dedicated 1989), north campus.
// From photos (Wikimedia Commons + the institute's own site): it is NOT tan brick or a domed rotunda. It is a
// red-orange Flemish-bond brick building banded with cream cast-stone courses at every window sill and head.
//  - South (Beckman Quadrangle) front: a five-storey office wing with gabled pavilions (stone-coped gables, a
//    semicircular lunette in each, toothed stone quoins); the two pavilions flanking the centre carry tall green
//    glass bows. On the quad axis a striped brick tower rises to a stepped (corbelled) top and a green glass
//    pyramid, with a faceted green glass bay on its face. In front of it stands a limestone gateway with a
//    barrel-vaulted arch, dark granite bands, the university seal and lanterns on granite pedestals.
//  - Ends: low-pitched gables with lunettes and round glass bays (the OSM bumps at each end).
//  - North: a three-storey laboratory wing roofed by a shallow segmental vault (curved gable ends with lunettes,
//    glass bows), joined to the office wing by a four-storey glass-roofed atrium that shows as a glazed recess on
//    the east (Mathews Ave parking) side. Roofs are pale grey-green standing-seam metal.
// The building sits ~1 degree off the grid; everything is built in a local frame (x east along the building,
// z south, origin on the tower axis at the south face) and the group is rotated into place.
import { drawDoor } from './door-kit.js';

export const meta = {
  name: 'Beckman Institute',
  osm: ['w138520025'],
  flyover: { r: 125, h: 34, y: 15, a0: -0.75, center: [-16, -918] },
};

const PHI = 0.0168;                 // rotation of the building frame (rad)
const ORG = [-12.0, -905.4];        // world position of the local origin

export function build(kit) {
  const T = kit.THREE;
  const MAT = {
    brick: kit.material({ color: '#a4624a', kind: 0 }),
    stone: kit.material({ color: '#d9ccb0', kind: 2, vertexColors: true }),
    metal: kit.material({ color: '#9fb2a8', kind: 5, rough: 0.5, metal: 0.45, vertexColors: true }),
    glass: kit.material({ color: '#34605a', kind: 4 }),
  };
  const GRANITE = '#4a4746', FRAME = '#2a3a37', GREENF = '#5b8a7c', BRONZE = '#9a7c55';
  const G = { brick: [], stone: [], metal: [], glass: [] };
  const RAW = { brick: [], stone: [], metal: [], glass: [], frame: [] };
  const tri = (m, a, b, c) => RAW[m].push(...a, ...b, ...c);
  const quad = (m, a, b, c, d) => { tri(m, a, b, c); tri(m, a, c, d); };
  // quad wound so that its face normal points along n
  const quadN = (m, q, n) => {
    const [a, b, c] = q, u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    const cr = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    if (cr[0] * n[0] + cr[1] * n[1] + cr[2] * n[2] < 0) q = q.slice().reverse();
    quad(m, ...q);
  };
  const add = (m, g, tint) => { if (tint) kit.tint(g, tint); G[m].push(g); return g; };
  const W = (x, z) => [ORG[0] + x * Math.cos(PHI) + z * Math.sin(PHI), ORG[1] - x * Math.sin(PHI) + z * Math.cos(PHI)];
  const colBox = (x0, x1, z0, z1, h) => { const [cx, cz] = W((x0 + x1) / 2, (z0 + z1) / 2); kit.collideBox(cx, cz, x1 - x0, z1 - z0, -PHI, h); };

  // ---------------------------------------------------------------- facade frames
  // path(u) -> point + frame; dir = along the facade (to the right seen from outside), n = outward normal
  const line = (ax, az, nx, nz) => u => ({ x: ax + nz * u, z: az - nx * u, dx: nz, dz: -nx, nx, nz });
  const PATH = { S: c => line(0, c, 0, 1), N: c => line(0, c, 0, -1), E: c => line(c, 0, 1, 0), W: c => line(c, 0, -1, 0) };
  const flip = s => s === 'N' || s === 'E';
  const toU = (s, a) => flip(s) ? -a : a;
  const urange = (s, a0, a1) => { const p = toU(s, a0), q = toU(s, a1); return p < q ? [p, q] : [q, p]; };
  const P = (f, y, d) => [f.x + f.nx * d, y, f.z + f.nz * d];

  function fbox(m, f, u0, u1, y0, y1, d0, d1, tint) {
    const uc = (u0 + u1) / 2, dc = (d0 + d1) / 2;
    return add(m, kit.box(u1 - u0, y1 - y0, d1 - d0, f.x + f.dx * uc + f.nx * dc, y0, f.z + f.dz * uc + f.nz * dc, Math.atan2(-f.dz, f.dx)), tint);
  }
  function beam(m, a, b, w, h, tint) {
    const A = new T.Vector3(...a), B = new T.Vector3(...b);
    const g = new T.BoxGeometry(w, h, A.distanceTo(B));
    g.applyMatrix4(new T.Matrix4().lookAt(A, B, new T.Vector3(0, 1, 0)));
    g.translate((A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2);
    return add(m, g, tint);
  }

  // Wall surface with rectangular openings, reveals, recessed glass, dark frames and stone sills.
  function gridWall(m, path, uA, uB, yA, yB, holes, { depth = 0.24 } = {}) {
    const uniq = a => [...new Set(a.map(v => Math.round(v * 1e4) / 1e4))].sort((p, q) => p - q);
    let us = [uA, uB]; holes.forEach(h => us.push(h.u0, h.u1));
    us = uniq(us).filter(u => u > uA - 1e-3 && u < uB + 1e-3); us[0] = uA; us[us.length - 1] = uB;
    let ys = [yA, yB]; holes.forEach(h => ys.push(h.y0, h.y1));
    ys = uniq(ys).filter(y => y > yA - 1e-3 && y < yB + 1e-3); ys[0] = yA; ys[ys.length - 1] = yB;
    for (let i = 0; i < us.length - 1; i++) {
      const fa = path(us[i]), fb = path(us[i + 1]), uc = (us[i] + us[i + 1]) / 2;
      let start = null;
      for (let j = 0; j < ys.length - 1; j++) {
        const yc = (ys[j] + ys[j + 1]) / 2;
        const inHole = holes.some(h => uc > h.u0 && uc < h.u1 && yc > h.y0 && yc < h.y1);
        if (!inHole && start === null) start = ys[j];
        const last = j === ys.length - 2;
        if (start !== null && (inHole || last)) {
          const e = inHole ? ys[j] : ys[j + 1];
          quad(m, P(fa, start, 0), P(fb, start, 0), P(fb, e, 0), P(fa, e, 0));
          start = null;
        }
      }
    }
    for (const h of holes) {
      const dp = h.depth ?? depth, fa = path(h.u0), fb = path(h.u1);
      quad(m, P(fa, h.y0, 0), P(fa, h.y0, -dp), P(fa, h.y1, -dp), P(fa, h.y1, 0));
      quad(m, P(fb, h.y0, 0), P(fb, h.y1, 0), P(fb, h.y1, -dp), P(fb, h.y0, -dp));
      if (h.y0 > yA + 0.01) quad(m, P(fa, h.y0, 0), P(fb, h.y0, 0), P(fb, h.y0, -dp), P(fa, h.y0, -dp));
      quad(m, P(fa, h.y1, 0), P(fa, h.y1, -dp), P(fb, h.y1, -dp), P(fb, h.y1, 0));
      quad('glass', P(fa, h.y0, -dp), P(fb, h.y0, -dp), P(fb, h.y1, -dp), P(fa, h.y1, -dp));
      const f = path(0), w = h.u1 - h.u0, bw = 0.07, v = h.v ?? 1, hz = h.h ?? 0;
      const fd = -dp + 0.04;   // frames: flat dark strips just proud of the glass
      for (let k = 1; k <= v; k++) { const u = h.u0 + w * k / (v + 1); quad('frame', P(path(u - bw / 2), h.y0, fd), P(path(u + bw / 2), h.y0, fd), P(path(u + bw / 2), h.y1, fd), P(path(u - bw / 2), h.y1, fd)); }
      for (let k = 1; k <= hz; k++) { const y = h.y0 + (h.y1 - h.y0) * k / (hz + 1); quad('frame', P(fa, y - bw / 2, fd), P(fb, y - bw / 2, fd), P(fb, y + bw / 2, fd), P(fa, y + bw / 2, fd)); }
      if (h.sill !== false && h.y0 > 0.4) {   // stone sill: front and top faces
        const sa = path(h.u0 - 0.08), sb = path(h.u1 + 0.08), y0 = h.y0 - 0.1, y1 = h.y0 + 0.005;
        quad('stone', P(sa, y0, 0.07), P(sb, y0, 0.07), P(sb, y1, 0.07), P(sa, y1, 0.07));
        quad('stone', P(sa, y1, 0.07), P(sb, y1, 0.07), P(sb, y1, -dp), P(sa, y1, -dp));
      }
    }
  }
  // facade on side s ('S','N','E','W') of plane c, natural range a0..a1 (x for S/N, z for E/W);
  // holes: { a: centre (natural), w, y0, y1, v, h }
  function facade(s, c, a0, a1, y0, y1, holes = [], opt) {
    const [uA, uB] = urange(s, a0, a1);
    gridWall('brick', PATH[s](c), uA, uB, y0, y1, holes.map(h => { const u = toU(s, h.a); return { ...h, u0: u - h.w / 2, u1: u + h.w / 2 }; }), opt);
  }
  // horizontal course (stone band, cornice) on a facade
  function band(s, c, a0, a1, y0, y1, d1 = 0.06, d0 = -0.15, m = 'stone', tint) {
    const [uA, uB] = urange(s, a0, a1); fbox(m, PATH[s](c)(0), uA, uB, y0, y1, d0, d1, tint);
  }
  // window centres along a stretch
  function cols(a0, a1, sp, margin = 1.0) {
    const n = Math.max(0, Math.floor((a1 - a0 - 2 * margin) / sp) + 1), out = [];
    const st = (a0 + a1) / 2 - (n - 1) * sp / 2;
    for (let k = 0; k < n; k++) out.push(st + k * sp);
    return out;
  }
  // toothed quoins on a vertical corner at (x, z); sx, sz = outward directions of the two faces
  function quoins(x, z, sx, sz, y0, y1, step = 1.25, hgt = 0.5) {
    let k = 0;
    for (let y = y0; y + hgt <= y1 + 0.01; y += step, k++) {
      const lx = k % 2 ? 0.9 : 0.45, lz = k % 2 ? 0.45 : 0.9;
      const xa = x + sx * 0.05, xb = x - sx * lx, za = z + sz * 0.05, zb = z - sz * lz, y1 = y + hgt;
      quadN('stone', [[xb, y, za], [xa, y, za], [xa, y1, za], [xb, y1, za]], [0, 0, sz]);
      quadN('stone', [[xa, y, za], [xa, y, zb], [xa, y1, zb], [xa, y1, za]], [sx, 0, 0]);
      quadN('stone', [[xb, y1, za], [xa, y1, za], [xa, y1, zb], [xb, y1, zb]], [0, 1, 0]);
      quadN('stone', [[xb, y, za], [xa, y, za], [xa, y, zb], [xb, y, zb]], [0, -1, 0]);
    }
  }
  // closed ring of a rectangle, for wrap-around courses
  const rect = (x0, x1, z0, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
  const ringBand = (r, d, y0, y1, m = 'stone', tint) => add(m, kit.extrude(kit.offset(r, d), y0, y1), tint);

  // Slab from a 2D (u, y) outline with holes on a straight facade; holes get recessed glass.
  function shapeWall(m, path, outline, holes = [], { t = 0.4, d0 = 0, glassD = 0.2, glass = true, tint } = {}) {
    const f = path(0);
    const v2 = pts => pts.map(([u, y]) => new T.Vector2(u, y));
    const shape = new T.Shape(v2(outline));
    holes.forEach(h => shape.holes.push(new T.Path(v2(h))));
    const M = new T.Matrix4().set(f.dx, 0, f.nx, f.x + f.nx * (d0 - t), 0, 1, 0, 0, f.dz, 0, f.nz, f.z + f.nz * (d0 - t), 0, 0, 0, 1);
    const g = new T.ExtrudeGeometry(shape, { depth: t, bevelEnabled: false, curveSegments: 1 });
    g.applyMatrix4(M); add(m, g, tint);
    if (glass) for (const h of holes) {
      const sg = new T.ShapeGeometry(new T.Shape(v2(h)));
      sg.translate(0, 0, t - d0 - glassD).applyMatrix4(M); G.glass.push(sg);
    }
  }
  const halfDisc = (cu, by, r, n = 10) => Array.from({ length: n + 1 }, (_, k) => [cu + r * Math.cos(Math.PI * k / n), by + r * Math.sin(Math.PI * k / n)]);
  function segArc(a, b, spring, rise, n = 10) {
    const hw = (b - a) / 2, mid = (a + b) / 2, R = (hw * hw + rise * rise) / (2 * rise), cy = spring + rise - R;
    const al = Math.atan2(spring - cy, hw), out = [];
    for (let k = 0; k <= n; k++) { const p = Math.PI - al - (Math.PI - 2 * al) * k / n; out.push([mid + R * Math.cos(p), cy + R * Math.sin(p)]); }
    return out;
  }
  // lunette: glazed half-disc with stone surround and glazing bars, on a gable face (natural centre a, base y)
  function lunette(s, c, a, by, r) {
    const path = PATH[s](c), f = path(0), u = toU(s, a);
    shapeWall('stone', path, [...halfDisc(u, by, r + 0.32), ...halfDisc(u, by, r).reverse()], [], { t: 0.3, d0: 0.08, glass: false });
    for (const k of [-0.5, 0, 0.5]) { const du = k * r; fbox('metal', f, u + du - 0.05, u + du + 0.05, by, by + Math.sqrt(r * r - du * du) - 0.03, -0.24, -0.16, FRAME); }
    fbox('stone', f, u - r - 0.45, u + r + 0.45, by - 0.18, by, -0.1, 0.16);
  }

  // Glass bay (bow) on a facade: plan points [[u, d]] (d outward), from y0 to y1, with frames, stone soffit
  // and metal cap.
  function bay(s, c, pts, y0, y1, { hstep = 1.0, vsub = 1, base = false } = {}) {
    const path = PATH[s](c), f = path(0);
    const at = ([u, d], y) => P(path(u), y, d);
    for (let k = 0; k < pts.length - 1; k++) {
      const a = pts[k], b = pts[k + 1];
      quad('glass', at(a, y0), at(b, y0), at(b, y1), at(a, y1));
      // frames: horizontal transoms and vertical mullions, slightly proud
      const nu = -(b[1] - a[1]), nd = b[0] - a[0], L = Math.hypot(nu, nd) || 1, o = 0.035;
      const off = ([u, d]) => [u + nu / L * o, d + nd / L * o];
      const A = off(a), B = off(b);
      for (let y = y0 + hstep; y < y1 - 0.2; y += hstep) quad('frame', at(A, y - 0.04), at(B, y - 0.04), at(B, y + 0.04), at(A, y + 0.04));
      for (let j = 0; j <= vsub; j++) {
        if (j === 0 && k > 0) continue;
        const t = j / vsub, U = A[0] + (B[0] - A[0]) * t, D = A[1] + (B[1] - A[1]) * t;
        const pu = U + (B[0] - A[0]) / L * 0.05, mu = U - (B[0] - A[0]) / L * 0.05, pd = D + (B[1] - A[1]) / L * 0.05, md = D - (B[1] - A[1]) / L * 0.05;
        quad('frame', at([mu, md], y0), at([pu, pd], y0), at([pu, pd], y1), at([mu, md], y1));
      }
    }
    const ring = pts.map(([u, d]) => { const p = P(path(u), 0, d); return [p[0], p[2]]; });
    const [u0, u1] = [pts[0][0], pts[pts.length - 1][0]];
    const back = [P(path(u1), 0, -0.3), P(path(u0), 0, -0.3)].map(p => [p[0], p[2]]);
    const plan = [...ring, ...back];
    add('metal', kit.extrude(kit.offset(plan, 0.12), y1, y1 + 0.35), FRAME);
    add('stone', kit.extrude(kit.offset(plan, 0.08), y0 - 0.3, y0));
    if (base) add('brick', kit.extrude(plan, 0, y0 - 0.3));
  }
  const bowPts = (uc, w, d, n = 8) => Array.from({ length: n + 1 }, (_, k) => { const th = Math.PI * k / n; return [uc - w / 2 * Math.cos(th), d * Math.sin(th)]; });

  // roof plane helper: thin slab (top + underside), metal
  function roofQuad(a, b, c, d, tint) {
    const dn = p => [p[0], p[1] - 0.14, p[2]];
    if (tint) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([...a, ...b, ...c, ...a, ...c, ...d, ...dn(d), ...dn(c), ...dn(b), ...dn(d), ...dn(b), ...dn(a)], 3)); g.computeVertexNormals(); add('metal', g, tint); return; }
    quad('metal', a, b, c, d); quad('metal', dn(d), dn(c), dn(b), dn(a));
  }

  // ================================================================ OFFICE WING (south, five storeys)
  const BX0 = -86.5, BX1 = 31.3, BS = 0, BN = -16.9, BW = 20.4, BE = 21.0;   // ends, faces, wall top, eave
  const SL = Math.tan(15 * Math.PI / 180), RIDGE_Z = (BS + BN) / 2;
  const roofY = z => BE + (Math.abs(z - RIDGE_Z) <= 8.8 ? (8.8 - Math.abs(z - RIDGE_Z)) * SL : 0) - 0.1;
  const RIDGE = BE + 8.8 * SL - 0.1;
  // window rows: ground floor, then four office floors 4.0 m apart
  const ROWS = [{ y0: 0.95, y1: 2.95 }];
  for (let f = 0; f < 4; f++) ROWS.push({ y0: 3.8 + 4 * f + 0.95, y1: 3.8 + 4 * f + 2.3 });
  const BANDS = []; for (const r of ROWS) BANDS.push([r.y0 - 0.22, r.y0], [r.y1, r.y1 + 0.22]);
  const winsAt = (as, w = 1.25, v = 1, h = 0) => as.flatMap(a => ROWS.map((r, i) => ({ a, w, y0: r.y0, y1: i === 0 ? r.y1 : r.y1, v: i === 0 ? 1 : v, h: i === 0 ? 1 : h })));
  function wingFace(s, c, a0, a1, holes, top = BW, coursesFrom = 0) {
    facade(s, c, a0, a1, 0, top, holes);
    band(s, c, a0, a1, 0, 0.6, 0.08);
    for (const [y0, y1] of BANDS) if (y0 >= coursesFrom) band(s, c, a0, a1, y0, y1);
    band(s, c, a0, a1, top, top + 0.3, 0.3); band(s, c, a0, a1, top + 0.3, top + 0.6, 0.5);
  }

  // pavilions on the quad front
  const PV = 1.0, PAVS = [
    { x0: -84.0, x1: -74.0, glass: false }, { x0: -56.5, x1: -46.5, glass: false },
    { x0: -28.0, x1: -18.0, glass: true }, { x0: 18.0, x1: 28.0, glass: true },
  ];
  const REC = -2.0;   // the bays either side of the tower are set back

  // south front: plain wing stretches between pavilions
  const sStretches = [[BX0, -84.0, BS], [-74.0, -56.5, BS], [-46.5, -28.0, BS], [-18.0, -5.2, REC], [5.2, 18.0, REC], [28.0, BX1, BS]];
  for (const [a0, a1, z] of sStretches) wingFace('S', z, a0, a1, winsAt(cols(a0, a1, 2.6, z === REC ? 1.6 : 1.1)), z === REC ? 20.95 : BW);

  // pavilions
  const PAPEX = BE + 5 * Math.tan(28 * Math.PI / 180);
  for (const p of PAVS) {
    const xc = (p.x0 + p.x1) / 2, w = p.x1 - p.x0, back = xc < -20 && xc > -30 || xc > 0 && xc < 30 ? REC : BS;
    let holes;
    if (p.glass) holes = [{ a: xc - 1.6, w: 1.4, y0: 0.95, y1: 2.95, v: 1, h: 1 }, { a: xc + 1.6, w: 1.4, y0: 0.95, y1: 2.95, v: 1, h: 1 }];
    else holes = ROWS.map(r => ({ a: xc, w: w > 11 ? 7.4 : 6.0, y0: r.y0, y1: r.y1, v: w > 11 ? 5 : 4, h: 0 }));
    facade('S', PV, p.x0, p.x1, 0, BW, holes);
    facade('W', p.x0, back, PV, 0, BW);
    facade('E', p.x1, back, PV, 0, BW);
    const r = rect(p.x0, p.x1, back - 0.5, PV);
    ringBand(r, 0.08, 0, 0.6);
    for (const [y0, y1] of BANDS) ringBand(r, 0.06, y0, y1);
    ringBand(r, 0.3, BW, BW + 0.3); ringBand(r, 0.5, BW + 0.3, BE);
    quoins(p.x1, PV, 1, 1, 0.6, BW - 0.2); quoins(p.x0, PV, -1, 1, 0.6, BW - 0.2);
    if (p.glass) bay('S', PV, bowPts(xc, 5.6, 0.95, 6), 4.5, 19.9, { hstep: 1.0, vsub: 1 });
    // front gable with lunette and stone coping
    const S = PATH.S(PV), apex = PAPEX;
    shapeWall('brick', S, [[p.x0, BE], [p.x1, BE], [xc, apex]], [halfDisc(xc, BE + 0.15, 1.05)], { t: 0.5 });
    lunette('S', PV, xc, BE + 0.15, 1.05);
    for (const sx of [-1, 1]) beam('stone', [xc + sx * (w / 2 + 0.35), BE - 0.1, PV + 0.12], [xc, apex + 0.22, PV + 0.12], 0.55, 0.3);
    // rear gable (above the atrium / garden)
    shapeWall('brick', PATH.N(BN), [[-p.x1, BE], [-p.x0, BE], [-xc, apex]], [], { t: 0.4 });
    // cross-gable roof running back over the wing
    const z0 = PV + 0.5, z1 = BN - 0.4, e = 0.45, ye = BE - 0.25;
    roofQuad([p.x0 - e, ye, z0], [xc, apex + 0.05, z0], [xc, apex + 0.05, z1], [p.x0 - e, ye, z1]);
    roofQuad([xc, apex + 0.05, z0], [p.x1 + e, ye, z0], [p.x1 + e, ye, z1], [xc, apex + 0.05, z1]);
    beam('metal', [xc, apex + 0.1, z0], [xc, apex + 0.1, z1], 0.3, 0.16);
    colBox(p.x0 - 0.1, p.x1 + 0.1, BS - 0.5, PV + 0.15, BW);
  }

  // north side of the wing: full facade over the garden, plain clerestory above the atrium roof
  const ATR_Y = 17.8;
  wingFace('N', BN, BX0, -59.1, winsAt(cols(BX0, -59.1, 2.6, 1.6)));
  facade('N', BN, -59.1, BX1, ATR_Y - 0.4, BW, cols(-59.1, BX1, 2.6, 1.5).filter(a => Math.abs(a) > 6 && !PAVS.some(p => a > p.x0 - 0.8 && a < p.x1 + 0.8)).map(a => ({ a, w: 1.25, y0: 18.75, y1: 19.9, v: 1 })));
  band('N', BN, -59.1, BX1, BW, BW + 0.3, 0.3); band('N', BN, -59.1, BX1, BW + 0.3, BE, 0.5);
  band('N', BN, -59.1, BX1, ROWS[4].y1, ROWS[4].y1 + 0.22);

  // ends: low gables with lunettes and round glass bays
  wingFace('W', BX0, BN, BS, winsAt([-14.75, -2.0]));
  bay('W', BX0, bowPts(toU('W', -8.65), 7.9, 3.7, 8), 4.2, 19.6, { base: true });
  wingFace('E', BX1, BN, BS, winsAt([-14.55, -2.85]));
  bay('E', BX1, bowPts(toU('E', -8.95), 6.5, 4.0, 8), 4.2, 19.6, { base: true });
  for (const [s, c] of [['W', BX0], ['E', BX1]]) {
    const [uA, uB] = urange(s, BN, BS), uR = toU(s, RIDGE_Z);
    shapeWall('brick', PATH[s](c), [[uA - 0.1, BE], [uB + 0.1, BE], [uR, RIDGE - 0.05]], [halfDisc(uR, BE + 0.08, 0.85)], { t: 0.5 });
    lunette(s, c, RIDGE_Z, BE + 0.08, 0.85);
    const f = PATH[s](c);
    beam('stone', P(f(uA - 0.45), BE - 0.1, 0.12), P(f(uR), RIDGE + 0.15, 0.12), 0.5, 0.28);
    beam('stone', P(f(uB + 0.45), BE - 0.1, 0.12), P(f(uR), RIDGE + 0.15, 0.12), 0.5, 0.28);
    quoins(c, BN, s === 'E' ? 1 : -1, -1, 0.6, BW - 0.2);
  }
  quoins(BX1, BS, 1, 1, 0.6, BW - 0.2); quoins(BX0, BS, -1, 1, 0.6, BW - 0.2);
  colBox(BX0 - 4.0, BX0, -12.8, -4.5, BW); colBox(BX1, BX1 + 4.3, -12.4, -5.5, BW);

  // main roof: low-pitched standing-seam metal, ridge along the wing
  {
    const xa = BX0 - 0.45, xb = BX1 + 0.45, zs = BS + 0.35, zn = BN - 0.35, yR = RIDGE;
    const south = [[xa, -18.0, zs], [-18.0, -5.2, REC + 0.35], [5.2, 18.0, REC + 0.35], [18.0, xb, zs]];
    for (const [x0, x1, z] of south) roofQuad([x0, roofY(z) - 0.02, z], [x1, roofY(z) - 0.02, z], [x1, yR, RIDGE_Z], [x0, yR, RIDGE_Z]);
    roofQuad([xb, BE - 0.12, zn], [xa, BE - 0.12, zn], [xa, yR, RIDGE_Z], [xb, yR, RIDGE_Z]);
    beam('metal', [xa, yR + 0.05, RIDGE_Z], [xb, yR + 0.05, RIDGE_Z], 0.3, 0.16);
    // standing seams (painted as thin ribs every 4 m on the south slope)
    for (let x = xa + 2; x < xb - 1; x += 4) if (Math.abs(x) > 5.6) {
      const z = (x > -18 && x < 18) ? REC + 0.35 : zs;
      beam('metal', [x, roofY(z) + 0.02, z], [x, yR + 0.02, RIDGE_Z], 0.05, 0.06);
    }
  }

  // ================================================================ TOWER
  const TX = 5.2, TZ0 = -10.4, TTOP = 32.5;
  {
    // front: entrance under the faceted glass bay
    facade('S', 0, -TX, TX, 0, TTOP, [{ a: 0, w: 4.4, y0: 0, y1: 3.9, v: 0, depth: 0.5, sill: false }]);
    drawDoor({ w: 4.4, h: 3.76, y0: 0.14, leaf: 2.35, pull: 'bar' }, toU('S', 0), 0.49, (role, u0, u1, y0, y1, d0, d1) => {
      if (role !== 'glass') fbox('metal', PATH.S(0)(0), u0, u1, y0, y1, -d1, -d0, role === 'pull' ? '#c6cacc' : FRAME);
    });
    for (const s of ['E', 'W']) {
      const c = s === 'E' ? TX : -TX;
      facade(s, c, TZ0, 0, 0, TTOP, [{ a: -1.05, w: 1.5, y0: 4.2, y1: TTOP - 2.0, v: 0, h: 0, depth: 0.18, sill: false }]);
    }
    facade('N', TZ0, -TX, TX, 22.2, TTOP);
    const r = rect(-TX, TX, TZ0, 0);
    for (let y = 4.0; y < TTOP - 0.5; y += 1.15) ringBand(r, 0.05, y, y + 0.2);
    ringBand([[-TX, TZ0], [TX, TZ0], [TX, 0], [2.3, 0], [2.3, -0.6], [-2.3, -0.6], [-2.3, 0], [-TX, 0]], 0.08, 0, 0.6);   // open at the doors
    ringBand(r, 0.12, TTOP - 0.3, TTOP);
    // corbelled stepped top, each step capped by a stone course
    for (let k = 1; k <= 4; k++) {
      const y0 = TTOP + 0.62 * (k - 1), rr = kit.offset(r, -0.42 * k + 0.1);
      add('brick', kit.extrude(rr, y0, y0 + 0.6));   // under the coping's top (flush, the two fought across the whole roof)
      add('stone', kit.extrude(kit.offset(rr, 0.06), y0 + 0.47, y0 + 0.62));
    }
    // green glass pyramid
    const yb = TTOP + 4 * 0.62, h = 3.3, i = 0.42 * 4 - 0.1, x0 = -TX + i, x1 = TX - i, z0 = TZ0 + i, z1 = -i, cx = 0, cz = (z0 + z1) / 2;
    const A = [x0, yb, z1], B = [x1, yb, z1], C = [x1, yb, z0], D = [x0, yb, z0], Tp = [cx, yb + h, cz];
    tri('glass', A, B, Tp); tri('glass', B, C, Tp); tri('glass', C, D, Tp); tri('glass', D, A, Tp);
    for (const q of [A, B, C, D]) beam('metal', q, Tp, 0.14, 0.14, GREENF);
    for (const [p, q] of [[A, B], [B, C], [C, D], [D, A]]) {
      beam('metal', p, q, 0.18, 0.18, GREENF);
      for (const t of [1 / 3, 2 / 3]) { const m = p.map((v, j) => v + (q[j] - v) * t); beam('metal', m, Tp, 0.07, 0.07, GREENF); }
    }
    add('metal', kit.cyl(0.06, 0.06, 1.0, cx, yb + h - 0.05, cz, 6), GREENF);
    // faceted green glass bay on the tower face (OSM chamfers)
    bay('S', 0, [[-3.65, 0], [-1.85, 1.5], [1.85, 1.5], [3.65, 0]], 6.5, TTOP - 2.3, { hstep: 1.15, vsub: 2 });
  }

  // ================================================================ GATEWAY (limestone arch on the quad axis)
  {
    const gx = 4.4, gz0 = 9.0, gz1 = 18.4, gh = 6.4, aw = 2.3, spring = 3.0, rise = 1.4;
    const outline = [[-gx, 0], [-aw, 0], [-aw, spring], ...segArc(-aw, aw, spring, rise, 10).slice(1, -1), [aw, spring], [aw, 0], [gx, 0], [gx, gh], [-gx, gh]];
    const shape = new T.Shape(outline.map(([u, y]) => new T.Vector2(u, y)));
    const g = new T.ExtrudeGeometry(shape, { depth: gz1 - gz0, bevelEnabled: false, curveSegments: 1 });
    g.translate(0, 0, gz0); add('stone', g);
    // granite bands, archivolt and cap
    for (const [y0, y1] of [[0, 0.5], [2.75, 3.0], [1.4, 1.55]]) for (const sx of [-1, 1]) add('stone', kit.box(gx - aw + 0.12, y1 - y0, gz1 - gz0 + 0.12, sx * (gx + aw) / 2, y0, (gz0 + gz1) / 2), GRANITE);
    add('stone', kit.extrude(kit.offset(rect(-gx, gx, gz0, gz1), 0.14), gh - 0.45, gh - 0.2), GRANITE);
    add('stone', kit.extrude(kit.offset(rect(-gx, gx, gz0, gz1), 0.22), gh - 0.2, gh + 0.05));
    const arcO = segArc(-aw - 0.35, aw + 0.35, spring, rise + 0.35, 10), arcI = segArc(-aw, aw, spring, rise, 10);
    for (const zf of [gz1, gz0]) {
      const pts = zf === gz1 ? [...arcO, ...arcI.slice().reverse()] : [...arcI, ...arcO.slice().reverse()];
      const sg = new T.ExtrudeGeometry(new T.Shape(pts.map(([u, y]) => new T.Vector2(u, y))), { depth: 0.08, bevelEnabled: false, curveSegments: 1 });
      sg.translate(0, 0, zf === gz1 ? gz1 : gz0 - 0.08); add('stone', sg, GRANITE);
    }
    // stepped flanking piers on the quad face
    for (const sx of [-1, 1]) {
      add('stone', kit.box(1.3, 4.6, 1.0, sx * (gx + 0.35), 0, gz1 - 0.2));
      add('stone', kit.box(1.42, 0.25, 1.12, sx * (gx + 0.35), 4.6, gz1 - 0.2), GRANITE);
      add('stone', kit.box(1.36, 0.4, 1.06, sx * (gx + 0.35), 0, gz1 - 0.2), GRANITE);
      add('stone', kit.box(1.36, 0.2, 1.06, sx * (gx + 0.35), 2.75, gz1 - 0.2), GRANITE);
    }
    // seal medallion
    add('metal', new T.CylinderGeometry(0.42, 0.42, 0.1, 14).rotateX(Math.PI / 2).translate(0, 5.25, gz1 + 0.05), BRONZE);
    // covered link back to the tower door
    add('stone', kit.box(4.2, 0.55, gz0 - 1.4, 0, 4.0, (gz0 + 1.4) / 2));
    add('stone', kit.box(4.3, 0.2, gz0 - 1.4, 0, 4.0, (gz0 + 1.4) / 2), GRANITE);
    for (const sx of [-1.8, 1.8]) for (const z of [3.2, 6.6]) add('stone', kit.box(0.5, 4.0, 0.5, sx, 0, z));
    // lanterns on granite pedestals and terrace
    for (const sx of [-1, 1]) {
      const x = sx * 6.3, z = gz1 - 0.3;
      add('stone', kit.box(1.0, 1.3, 1.0, x, 0, z), GRANITE);
      add('stone', kit.box(1.1, 0.12, 1.1, x, 1.3, z));
      add('metal', kit.box(0.42, 0.85, 0.42, x, 1.42, z), FRAME);
      kit.lamp(x, 1.85, z, 0.4, 16); add('stone', kit.box(0.34, 0.6, 0.44, x, 1.55, z));
      add('metal', kit.cyl(0.05, 0.3, 0.28, x, 2.27, z, 8), FRAME);
      kit.collideCircle(...W(x, z), 0.7, 2.6);
    }
    // the way in: under the arch and along the link to the doors, between the piers (the outline has it all solid)
    kit.reshapeFootprint(meta.osm[0], (r) => r.filter(([x, z]) => !(z > -905 && x > -20 && x < -5)));
    for (const sx of [-1, 1]) {
      colBox(Math.min(sx * aw, sx * (gx + 1)), Math.max(sx * aw, sx * (gx + 1)), gz0, gz1 + 0.3, gh);
      for (const z of [3.2, 6.6]) colBox(sx * 1.8 - 0.25, sx * 1.8 + 0.25, z - 0.25, z + 0.25, 4);
    }
    add('stone', kit.box(15.0, 0.12, 4.0, 0, 0, gz1 + 1.6));
    add('stone', kit.box(10.0, 0.14, 16.5, 0, 0, 9.3));
  }

  // ================================================================ LAB WING (north, three tall storeys, vaulted)
  const LX0 = -59.1, LX1 = 58.6, LS = -26.3, LN = -53.5, LW = 18.4, LE = 19.0;
  const LROWS = [0, 6.2, 12.4].map(b => ({ y0: b + 1.3, y1: b + 3.9 }));
  const LBANDS = []; for (const r of LROWS) LBANDS.push([r.y0 - 0.22, r.y0], [r.y1, r.y1 + 0.22]);
  function labFace(s, c, a0, a1, holes) {
    facade(s, c, a0, a1, 0, LW, holes);
    band(s, c, a0, a1, 0, 0.6, 0.08);
    for (const [y0, y1] of LBANDS) band(s, c, a0, a1, y0, y1);
    band(s, c, a0, a1, LW, LW + 0.3, 0.3); band(s, c, a0, a1, LW + 0.3, LE, 0.5);
  }
  const FINS = [-29.4, 0, 29.4], FW = 1.8;
  const lwins = (as, w = 3.4, v = 2) => as.flatMap(a => LROWS.map(r => ({ a, w, y0: r.y0, y1: r.y1, v, h: 1 })));
  const modules = [[LX0, FINS[0] - FW], [FINS[0] + FW, FINS[1] - FW], [FINS[1] + FW, FINS[2] - FW], [FINS[2] + FW, LX1]];
  labFace('N', LN, LX0, LX1, lwins(modules.flatMap(([a, b]) => cols(a, b, 6.6, 2.4))));
  labFace('S', LS, BX1, LX1, lwins(cols(BX1, LX1, 6.6, 2.6)));
  labFace('E', LX1, LN, LS, lwins([-30.5, -51.0], 1.4, 1));
  bay('E', LX1, bowPts(toU('E', -43.0), 10.0, 1.6, 8), 6.4, 17.4, { base: false, vsub: 1 });
  labFace('W', LX0, LN, LS, lwins([-29.0, -51.0], 1.4, 1));
  bay('W', LX0, bowPts(toU('W', -40.0), 10.0, 1.6, 8), 6.4, 17.4, { base: false, vsub: 1 });
  colBox(LX1, LX1 + 1.7, -48.2, -37.8, 18); colBox(LX0 - 1.7, LX0, -45.2, -34.8, 18);
  for (const [x, sz] of [[LX0, -1], [LX1, 1]]) { quoins(x, LN, sz, -1, 0.6, LW - 0.2); quoins(x, LS, sz, 1, 0.6, LW - 0.2); }

  // shallow segmental vault, axis east-west, with curved gable ends (lunettes)
  {
    const zc = (LS + LN) / 2, half = (LS - LN) / 2 + 0.4, rise = 3.3, ys = LE - 0.1;
    const R = (half * half + rise * rise) / (2 * rise), cy = ys + rise - R;
    const yv = z => cy + Math.sqrt(Math.max(0, R * R - (z - zc) ** 2));
    const n = 14, xa = LX0 - 0.4, xb = LX1 + 0.4;
    for (let k = 0; k < n; k++) {
      const za = zc - half + 2 * half * k / n, zb = zc - half + 2 * half * (k + 1) / n;
      roofQuad([xb, yv(za), za], [xa, yv(za), za], [xa, yv(zb), zb], [xb, yv(zb), zb]);
    }
    for (const [s, c] of [['E', LX1], ['W', LX0]]) {
      const [uA, uB] = urange(s, LN, LS), f = PATH[s](c), arc = [];
      for (let k = 0; k <= 16; k++) { const u = uA + (uB - uA) * k / 16; arc.push([u, yv(s === 'E' ? -u : u) - 0.05]); }
      const uM = toU(s, zc);
      shapeWall('brick', f, [[uA, LW], [uB, LW], ...arc.slice().reverse()], [halfDisc(uM, LE + 0.1, 1.25)], { t: 0.5 });
      lunette(s, c, zc, LE + 0.1, 1.25);
      for (let k = 0; k < 16; k++) beam('stone', P(f(arc[k][0]), arc[k][1] + 0.12, 0.12), P(f(arc[k + 1][0]), arc[k + 1][1] + 0.12, 0.12), 0.5, 0.28);
    }
    // brick fins (stair / service cores) across the vault, hipped metal caps
    for (const fx of FINS) {
      const z0 = LN - 0.6, z1 = LS + 0.2, top = 23.4;
      add('brick', kit.box(2 * FW, top, z1 - z0, fx, 0, (z0 + z1) / 2));
      add('stone', kit.extrude(kit.offset(rect(fx - FW, fx + FW, z0, z1), 0.25), top - 0.3, top));
      for (const [y0, y1] of LBANDS) add('stone', kit.box(2 * FW + 0.1, y1 - y0, 0.1, fx, y0, z0));
      const e = 0.35, x0 = fx - FW - e, x1 = fx + FW + e, za = z0 - e, zb = z1 + e, hw = FW + e, yr = top + 1.4;
      const R1 = [fx, yr, za + hw], R2 = [fx, yr, zb - hw];
      roofQuad([x1, top, zb], [x1, top, za], R1, R2); roofQuad([x0, top, za], [x0, top, zb], R2, R1);
      tri('metal', [x1, top, za], [x0, top, za], R1); tri('metal', [x0, top, zb], [x1, top, zb], R2);
    }
    // brick exhaust stack with a steel flue
    add('brick', kit.box(3.2, 9.5, 3.2, 21.0, 18.5, -31.0));
    add('stone', kit.box(3.5, 0.35, 3.5, 21.0, 27.65, -31.0));
    add('metal', kit.cyl(0.75, 0.75, 2.6, 21.0, 28.0, -31.0, 12), '#d8dcdc');
  }

  // ================================================================ ATRIUM (glass roof between the wings)
  {
    const z0 = BN, z1 = LS, zc = (z0 + z1) / 2, yr = ATR_Y + 2.0, xa = LX0, xb = BX1;
    quad('glass', [xa, ATR_Y, z0], [xb, ATR_Y, z0], [xb, yr, zc], [xa, yr, zc]);
    quad('glass', [xb, ATR_Y, z1], [xa, ATR_Y, z1], [xa, yr, zc], [xb, yr, zc]);
    beam('metal', [xa, yr + 0.05, zc], [xb, yr + 0.05, zc], 0.25, 0.25, FRAME);
    for (let x = xa + 3; x < xb; x += 3) { beam('metal', [x, ATR_Y + 0.05, z0], [x, yr + 0.05, zc], 0.1, 0.12, FRAME); beam('metal', [x, ATR_Y + 0.05, z1], [x, yr + 0.05, zc], 0.1, 0.12, FRAME); }
    facade('S', LS, LX0, BX1, ATR_Y - 0.4, LW);
    band('S', LS, LX0, BX1, LW, LW + 0.3, 0.3); band('S', LS, LX0, BX1, LW + 0.3, LE, 0.5);
    // glazed atrium ends (east = Mathews Ave entrance, west = garden)
    for (const [s, c] of [['E', BX1], ['W', LX0]]) {
      facade(s, c, z1, z0, 0, ATR_Y, [{ a: zc, w: z0 - z1 - 1.2, y0: 0.6, y1: ATR_Y - 0.5, v: 3, h: 6, depth: 0.35, sill: false }]);
      const f = PATH[s](c), [uA, uB] = urange(s, z1, z0), uM = toU(s, zc);
      quad('glass', P(f(uA), ATR_Y, -0.2), P(f(uB), ATR_Y, -0.2), P(f(uM), yr, -0.2), P(f(uM), yr, -0.2));
      band(s, c, z1, z0, 0, 0.6, 0.08);
      band(s, c, z1, z0, ATR_Y - 0.5, ATR_Y, 0.15, -0.2, 'metal', FRAME);
      fbox('stone', f(0), uM - 1.8, uM + 1.8, 3.4, 3.8, -0.1, 1.6);
    }
  }

  // ---------------------------------------------------------------- assemble
  for (const m of Object.keys(RAW)) if (RAW[m].length) {
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(RAW[m], 3)); g.computeVertexNormals();
    if (m === 'frame') G.metal.push(kit.tint(g, FRAME)); else G[m].push(g);
  }
  const group = new T.Group();
  for (const m of Object.keys(G)) if (G[m].length) group.add(kit.merge(G[m], MAT[m]));
  group.position.set(ORG[0], 0, ORG[1]);
  group.rotation.y = PHI;
  group.updateMatrixWorld(true);
  return { object: group };
}
