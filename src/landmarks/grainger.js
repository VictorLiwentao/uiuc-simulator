// Grainger Engineering Library Information Center (1994), north side of the John Bardeen Engineering Quad.
// From photos: a concave (crescent) red-brick centre range facing the quad, two square end pavilions with
// steep standing-seam metal hip roofs, a semicircular eyebrow window in each pavilion roof, tall brick
// chimneys, a three-arch loggia at the base of each pavilion, a diamond (diaper) lattice in darker brick on
// the pavilion fronts, limestone string course / frieze / cornice, a glazed skylight band on the centre roof
// and a small semicircular columned entrance porch with a balcony at the middle of the curve.
// The plan follows the OSM outline: the centre range is an annular sector concentric with the quad.

export const meta = {
  name: 'Grainger Engineering Library',
  osm: ['w137624140'],
  flyover: { r: 92, h: 30, y: 11, a0: -0.45, center: [29.2, -556] },
};

export function build(kit) {
  const T = kit.THREE;
  const MAT = {
    brick: kit.material({ color: '#a2533b', kind: 0 }),
    stone: kit.material({ color: '#ddd3bd', kind: 2 }),
    roof: kit.material({ color: '#8e9494', kind: 5, rough: 0.5, metal: 0.4 }),
    glass: kit.material({ color: '#2d4547', kind: 4 }),
    dark: kit.material({ color: '#823f2f', kind: 2, rough: 0.9 }),
  };
  const G = { brick: [], stone: [], roof: [], glass: [], dark: [] };
  const RAW = { brick: [], stone: [], roof: [], glass: [], dark: [] };
  const tri = (m, a, b, c) => RAW[m].push(...a, ...b, ...c);
  const quad = (m, a, b, c, d) => { tri(m, a, b, c); tri(m, a, c, d); };

  // ---------------------------------------------------------------- facade paths
  // A path maps u (metres along the facade, increasing to the right as seen from outside) to a point and
  // its frame: dir (along), n (outward normal). dir = up x n so face-local bases are right-handed.
  const C = [29.15, -488.1];                       // centre of the crescent (on the quad)
  const RS = 69.0, RN = 91.6, RM = 80.3;           // south wall, north wall, ridge radii
  const line = (ax, az, nx, nz) => u => ({ x: ax + nz * u, z: az - nx * u, dx: nz, dz: -nx, nx, nz });
  const arc = (R, out) => u => {
    const th = out > 0 ? -u / R : u / R, s = Math.sin(th), c = Math.cos(th);
    const nx = out > 0 ? s : -s, nz = out > 0 ? -c : c;
    return { x: C[0] + R * s, z: C[1] - R * c, dx: nz, dz: -nx, nx, nz };
  };
  const P = (f, y, d) => [f.x + f.nx * d, y, f.z + f.nz * d];
  const shift = (path, d) => u => { const f = path(u); return { ...f, x: f.x + f.nx * d, z: f.z + f.nz * d }; };

  // box aligned to a facade frame f: u/d relative to f's point
  function fbox(m, f, u0, u1, y0, y1, d0, d1) {
    const uc = (u0 + u1) / 2, dc = (d0 + d1) / 2;
    G[m].push(kit.box(u1 - u0, y1 - y0, d1 - d0, f.x + f.dx * uc + f.nx * dc, y0, f.z + f.dz * uc + f.nz * dc, Math.atan2(-f.dz, f.dx)));
  }
  // box between two 3D points
  function beam(m, a, b, w, h) {
    const A = new T.Vector3(...a), B = new T.Vector3(...b);
    const g = new T.BoxGeometry(w, h, A.distanceTo(B));
    g.applyMatrix4(new T.Matrix4().lookAt(A, B, new T.Vector3(0, 1, 0)));
    g.translate((A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2);
    G[m].push(g);
  }

  // Wall surface (no thickness) with rectangular openings, reveals and recessed glass. Works on arcs.
  function gridWall(m, path, uA, uB, yA, yB, holes, { depth = 0.22, step = 0 } = {}) {
    const uniq = a => [...new Set(a.map(v => Math.round(v * 1e4) / 1e4))].sort((p, q) => p - q);
    let us = [uA, uB]; holes.forEach(h => us.push(h.u0, h.u1));
    if (step) for (let u = uA + step; u < uB - 0.3; u += step) if (!holes.some(h => u > h.u0 - 0.3 && u < h.u1 + 0.3)) us.push(u);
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
      windowDetail(path, h, dp);
    }
  }
  // white mullions / transoms and a limestone sill
  function windowDetail(path, h, dp) {
    const f = path((h.u0 + h.u1) / 2), w = h.u1 - h.u0, hw = w / 2, bw = 0.07;
    const v = h.v ?? 1, hz = h.h ?? 1;
    for (let k = 1; k <= v; k++) { const u = -hw + w * k / (v + 1); fbox('stone', f, u - bw / 2, u + bw / 2, h.y0, h.y1, -dp, -dp + 0.07); }
    for (let k = 1; k <= hz; k++) { const y = h.y0 + (h.y1 - h.y0) * k / (hz + 1); fbox('stone', f, -hw, hw, y - bw / 2, y + bw / 2, -dp, -dp + 0.07); }
    if (h.sill !== false && h.y0 > 0.4) fbox('stone', f, -hw - 0.1, hw + 0.1, h.y0 - 0.13, h.y0, -0.05, 0.09);
  }
  const win = (u, w, y0, y1, o = {}) => ({ u0: u - w / 2, u1: u + w / 2, y0, y1, ...o });

  // Solid wall slab on a straight path from a 2D (u, y) outline with holes; holes get recessed glass.
  function shapeWall(m, path, outline, holes = [], { t = 0.4, d0 = 0, glassD = 0.22, glass = true, gm = 'glass' } = {}) {
    const f = path(0);
    const v2 = pts => pts.map(([u, y]) => new T.Vector2(u, y));
    const shape = new T.Shape(v2(outline));
    holes.forEach(h => shape.holes.push(new T.Path(v2(h))));
    const M = new T.Matrix4().set(f.dx, 0, f.nx, f.x + f.nx * (d0 - t), 0, 1, 0, 0, f.dz, 0, f.nz, f.z + f.nz * (d0 - t), 0, 0, 0, 1);
    const g = new T.ExtrudeGeometry(shape, { depth: t, bevelEnabled: false, curveSegments: 1 });
    g.applyMatrix4(M); G[m].push(g);
    if (glass) for (const h of holes) {
      const sg = new T.ShapeGeometry(new T.Shape(v2(h)));
      sg.translate(0, 0, t - d0 - glassD).applyMatrix4(M); G[gm].push(sg);
    }
    return M;
  }
  const rectPts = (u0, u1, y0, y1) => [[u0, y0], [u1, y0], [u1, y1], [u0, y1]];
  function segArc(a, b, spring, rise, n = 10) {  // points over a segmental arch from (a,spring) to (b,spring)
    const hw = (b - a) / 2, mid = (a + b) / 2, R = (hw * hw + rise * rise) / (2 * rise), cy = spring + rise - R;
    const al = Math.atan2(spring - cy, hw), out = [];
    for (let k = 0; k <= n; k++) { const p = Math.PI - al - (Math.PI - 2 * al) * k / n; out.push([mid + R * Math.cos(p), cy + R * Math.sin(p)]); }
    return out;
  }
  const circlePts = (cu, cy, r, n = 14) => Array.from({ length: n }, (_, k) => [cu + r * Math.cos(2 * Math.PI * k / n), cy + r * Math.sin(2 * Math.PI * k / n)]);
  // arcade wall ("comb") with segmental arches open to the ground
  function combOutline(L, H, arches) {
    const pts = [[0, 0]];
    for (const a of arches) { pts.push([a.a, 0], [a.a, a.spring]); segArc(a.a, a.b, a.spring, a.rise).slice(1, -1).forEach(p => pts.push(p)); pts.push([a.b, a.spring], [a.b, 0]); }
    pts.push([L, 0], [L, H], [0, H]);
    return pts;
  }
  const archOpening = a => [[a.a, 0], [a.b, 0], ...segArc(a.a, a.b, a.spring, a.rise).reverse()];

  // Diamond lattice of dark headers on a straight face, clipped around openings
  function lattice(path, uA, uB, yA, yB, excl, uc) {
    const sx = 1.8, m = 0.7, H = yB - yA, hw = 0.042, dd = 0.015;
    for (const s of [1, -1]) {
      const k0 = Math.floor((uA - H / m - uc) / sx) - 1, k1 = Math.ceil((uB + H / m - uc) / sx) + 1;
      for (let k = k0; k <= k1; k++) {
        const ui = uc + k * sx;
        let iv = s > 0 ? [[Math.max(uA, ui), Math.min(uB, ui + H / m)]] : [[Math.max(uA, ui - H / m), Math.min(uB, ui)]];
        iv = iv.filter(([a, b]) => b - a > 0.05);
        for (const e of excl) {
          let lo = s > 0 ? ui + (e.y0 - yA) / m : ui - (e.y1 - yA) / m, hi = s > 0 ? ui + (e.y1 - yA) / m : ui - (e.y0 - yA) / m;
          lo = Math.max(lo, e.u0); hi = Math.min(hi, e.u1);
          if (hi <= lo) continue;
          const nv = [];
          for (const [a, b] of iv) { if (hi <= a || lo >= b) { nv.push([a, b]); continue; } if (lo > a) nv.push([a, lo]); if (hi < b) nv.push([hi, b]); }
          iv = nv.filter(([a, b]) => b - a > 0.05);
        }
        const yf = u => yA + s * m * (u - ui);
        for (const [a, b] of iv) {
          const fa = path(a), fb = path(b);
          quad('dark', P(fa, yf(a) - hw, dd), P(fb, yf(b) - hw, dd), P(fb, yf(b) + hw, dd), P(fa, yf(a) + hw, dd));
        }
      }
    }
  }
  // curved band (string course, cornice) on an arc path: front at d1, back at d0
  function arcBand(m, path, uA, uB, y0, y1, d0, d1, step = 1.6) {
    const n = Math.max(2, Math.ceil((uB - uA) / step));
    for (let k = 0; k < n; k++) {
      const fa = path(uA + (uB - uA) * k / n), fb = path(uA + (uB - uA) * (k + 1) / n);
      quad(m, P(fa, y0, d1), P(fb, y0, d1), P(fb, y1, d1), P(fa, y1, d1));
      quad(m, P(fa, y1, d1), P(fb, y1, d1), P(fb, y1, d0), P(fa, y1, d0));
      quad(m, P(fa, y0, d1), P(fa, y0, d0), P(fb, y0, d0), P(fb, y0, d1));
    }
  }

  // ---------------------------------------------------------------- end pavilions
  const PAV = { top: 13.2, frieze: 11.9, roofE: 13.22, roofT: 21.4, sc0: 4.2, sc1: 4.6 };
  function hipRoof(x0, x1, z0, z1, o) {
    const X0 = x0 - o, X1 = x1 + o, Z0 = z0 - o, Z1 = z1 + o, hw = (X1 - X0) / 2, cx = (X0 + X1) / 2;
    const ye = PAV.roofE, yt = PAV.roofT;
    const Rn = [cx, yt, Z0 + hw], Rs = [cx, yt, Z1 - hw];
    const a = [X0, ye, Z1], b = [X1, ye, Z1], c = [X1, ye, Z0], d = [X0, ye, Z0];
    tri('roof', a, b, Rs); quad('roof', b, c, Rn, Rs); tri('roof', c, d, Rn); quad('roof', d, a, Rs, Rn);
    const yf = ye - 0.22, dn = p => [p[0], yf, p[2]];
    quad('roof', dn(a), dn(b), b, a); quad('roof', dn(b), dn(c), c, b); quad('roof', dn(c), dn(d), d, c); quad('roof', dn(d), dn(a), a, d);
    quad('roof', dn(d), dn(c), dn(b), dn(a));
    // hip and ridge caps
    const up = p => [p[0], p[1] + 0.06, p[2]];
    beam('roof', up(a), up(Rs), 0.28, 0.14); beam('roof', up(b), up(Rs), 0.28, 0.14);
    beam('roof', up(c), up(Rn), 0.28, 0.14); beam('roof', up(d), up(Rn), 0.28, 0.14);
    beam('roof', up(Rs), up(Rn), 0.32, 0.18);
    return { slope: (yt - ye) / hw, Rs, cx };
  }

  function pavilion(x0, x1, z0, z1, side, zJ) {
    const W = x1 - x0, D = z1 - z0, uc = W / 2;
    const south = line(x0, z1, 0, 1), north = line(x1, z0, 0, -1);
    const west = line(x0, z0, -1, 0), east = line(x1, z1, 1, 0);
    const outer = side < 0 ? west : east, inner = side < 0 ? east : west;
    const fromN = k => side < 0 ? k : D - k;               // distance from north end -> u on the outer face
    const ret = z1 - zJ, rA = side < 0 ? 0 : D - ret, rB = side < 0 ? ret : D;

    // south: three-arch loggia, then two storeys with lattice, eyebrow window in the roof
    const endP = 1.5, inP = 1.0, aw = (W - 2 * endP - 2 * inP) / 3;
    const arches = [0, 1, 2].map(i => ({ a: endP + i * (aw + inP), b: endP + i * (aw + inP) + aw, spring: 2.35, rise: 1.35 }));
    shapeWall('brick', south, combOutline(W, PAV.sc0, arches), [], { t: 0.6, glass: false });
    const piers = [[0, endP], ...arches.slice(0, 2).map(a => [a.b, a.b + inP]), [W - endP, W]];
    for (const [p0, p1] of piers) fbox('stone', south(0), p0 - 0.03, p1 + 0.03, 0, 0.5, -0.6, 0.05);
    const back = shift(south, -3.0);
    gridWall('brick', back, 0, W, 0, 4.0, arches.map(a => win((a.a + a.b) / 2, aw - 1.4, 0, 3.15, { v: 3, h: 1, depth: 0.12, sill: false })));
    { const fa = south(0), fb = south(W); quad('stone', P(fa, 4.0, -3.0), P(fb, 4.0, -3.0), P(fb, 4.0, -0.6), P(fa, 4.0, -0.6)); }
    const sWin = [
      win(uc - 1.35, 2.3, 4.95, 6.65, { v: 2, h: 1 }), win(uc + 1.35, 2.3, 4.95, 6.65, { v: 2, h: 1 }),
      win(uc - 6.4, 1.0, 4.95, 6.65, { v: 0, h: 1 }), win(uc + 6.4, 1.0, 4.95, 6.65, { v: 0, h: 1 }),
      win(uc - 1.35, 2.3, 8.0, 11.3, { v: 2, h: 2 }), win(uc + 1.35, 2.3, 8.0, 11.3, { v: 2, h: 2 }),
    ];
    gridWall('brick', south, 0, W, PAV.sc0, PAV.top, sWin);
    lattice(south, 0, W, PAV.sc1 + 0.05, PAV.frieze - 0.05, sWin.map(h => ({ u0: h.u0 - 0.12, u1: h.u1 + 0.12, y0: h.y0 - 0.2, y1: h.y1 + 0.12 })), uc);

    // eyebrow (lunette) window and its vault running back into the hip roof
    const lb = 13.55, lr = 3.05, lo = 3.35, lf = -0.12;
    const half = (r, n = 10) => Array.from({ length: n + 1 }, (_, k) => [uc + r * Math.cos(Math.PI * k / n), lb + r * Math.sin(Math.PI * k / n)]);
    shapeWall('dark', south, [...half(lo), ...half(lr).reverse()], [], { t: 0.5, d0: lf, glass: false });
    { const sg = new T.ShapeGeometry(new T.Shape(half(lr).map(([u, y]) => new T.Vector2(u, y))));
      const f = south(0), d = lf - 0.25;
      sg.applyMatrix4(new T.Matrix4().set(f.dx, 0, f.nx, f.x + f.nx * d, 0, 1, 0, 0, f.dz, 0, f.nz, f.z + f.nz * d, 0, 0, 0, 1)); G.glass.push(sg); }
    for (const du of [-2.0, -1.0, 0, 1.0, 2.0]) fbox('stone', south(0), uc + du - 0.04, uc + du + 0.04, lb, lb + Math.sqrt(lr * lr - du * du), lf - 0.25, lf - 0.18);
    fbox('stone', south(0), uc - lr, uc + lr, lb + 1.3, lb + 1.38, lf - 0.25, lf - 0.18);
    fbox('stone', south(0), uc - lo - 0.1, uc + lo + 0.1, lb - 0.12, lb, lf - 0.3, lf + 0.12);
    { const n = 10, zf = z1 + lf - 0.02, zb = z1 - 6.6, cx = x0 + uc;
      for (let k = 0; k < n; k++) {
        const pa = Math.PI * k / n, pb = Math.PI * (k + 1) / n;
        const A = [cx + lo * Math.cos(pa), lb + lo * Math.sin(pa)], B = [cx + lo * Math.cos(pb), lb + lo * Math.sin(pb)];
        quad('roof', [A[0], A[1], zf], [A[0], A[1], zb], [B[0], B[1], zb], [B[0], B[1], zf]);
      } }

    // outer side: round-headed ground windows, tall paired windows above
    const bay = D / 5, ow = [], up = [];
    for (let k = 0; k < 4; k++) {
      const u = fromN((k + 0.5) * bay);
      ow.push([[u - 1.1, 0.8], [u + 1.1, 0.8], [u + 1.1, 2.7], ...Array.from({ length: 9 }, (_, j) => [u + 1.1 * Math.cos(Math.PI * (j + 1) / 10), 2.7 + 1.1 * Math.sin(Math.PI * (j + 1) / 10)]), [u - 1.1, 2.7]]);
      up.push(win(u - 0.9, 1.3, 5.0, 11.2, { v: 1, h: 4 }), win(u + 0.9, 1.3, 5.0, 11.2, { v: 1, h: 4 }));
    }
    shapeWall('brick', outer, rectPts(0, D, 0, PAV.sc0), ow);
    for (const pts of ow) { const u = (pts[0][0] + pts[1][0]) / 2; fbox('stone', outer(0), u - 1.2, u + 1.2, 0.68, 0.8, -0.05, 0.08); fbox('stone', outer(0), u - 0.18, u + 0.18, 3.55, 3.95, 0, 0.06); }
    gridWall('brick', outer, 0, D, PAV.sc0, PAV.top, up);
    fbox('stone', outer(0), 0, D, 0, 0.5, -0.3, 0.05);

    // north side (not photographed: inferred, same language as the outer side)
    const nb = W / 4, nw = [];
    for (let k = 0; k < 4; k++) {
      const u = (k + 0.5) * nb;
      nw.push(win(u, 2.0, 1.0, 3.0, { v: 1, h: 1 }), win(u - 0.9, 1.3, 5.0, 11.2, { v: 1, h: 4 }), win(u + 0.9, 1.3, 5.0, 11.2, { v: 1, h: 4 }));
    }
    gridWall('brick', north, 0, W, 0, PAV.top, nw);
    fbox('stone', north(0), 0, W, 0, 0.5, -0.3, 0.05);

    // inner return toward the curved centre: blind arch, oculus, lattice; plain strip above the centre roof
    const rc = (rA + rB) / 2, ia = { a: rc - 2.2, b: rc + 2.2, spring: 2.35, rise: 1.25 };
    const io = combOutline(rB - rA, PAV.sc0, [{ ...ia, a: ia.a - rA, b: ia.b - rA }]).map(([u, y]) => [u + rA, y]);
    shapeWall('brick', inner, io, [], { t: 0.7, glass: false });
    { const g = new T.ShapeGeometry(new T.Shape(archOpening(ia).map(([u, y]) => new T.Vector2(u, y)))); const f = inner(0), d = -0.66;
      g.applyMatrix4(new T.Matrix4().set(f.dx, 0, f.nx, f.x + f.nx * d, 0, 1, 0, 0, f.dz, 0, f.nz, f.z + f.nz * d, 0, 0, 0, 1)); G.glass.push(g); }
    fbox('stone', inner(0), rA, ia.a, 0, 0.5, -0.3, 0.05); fbox('stone', inner(0), ia.b, rB, 0, 0.5, -0.3, 0.05);
    shapeWall('brick', inner, rectPts(rA, rB, PAV.sc0, PAV.top), [circlePts(rc, 7.7, 0.68)], { glassD: 0.25 });
    shapeWall('stone', inner, circlePts(rc, 7.7, 0.95), [circlePts(rc, 7.7, 0.68)], { t: 0.12, d0: 0.07, glass: false });
    lattice(inner, rA, rB, PAV.sc1 + 0.05, PAV.frieze - 0.05, [{ u0: rc - 1.05, u1: rc + 1.05, y0: 6.65, y1: 8.75 }], rc);
    if (side < 0) gridWall('brick', inner, rB, D, 10.6, PAV.top, []); else gridWall('brick', inner, 0, rA, 10.6, PAV.top, []);

    // limestone string course, frieze and two-step cornice wrapping the pavilion
    const ring = [[x0, z1], [x1, z1], [x1, z0], [x0, z0]];
    G.stone.push(kit.extrude(kit.offset(ring, 0.08), PAV.sc0, PAV.sc1));
    G.stone.push(kit.extrude(kit.offset(ring, 0.03), PAV.frieze, 12.6));
    G.stone.push(kit.extrude(kit.offset(ring, 0.25), 12.6, 12.85));
    G.stone.push(kit.extrude(kit.offset(ring, 0.6), 12.85, PAV.top));

    // hip roof and chimney (on the ridge, toward the outer side)
    const hr = hipRoof(x0, x1, z0, z1, 0.7);
    const chx = hr.cx + side * 1.0, chz = hr.Rs[2] - 1.2;
    G.brick.push(kit.box(3.4, 8.0, 2.1, chx, 17.0, chz));
    G.stone.push(kit.box(3.52, 0.3, 2.22, chx, 23.0, chz));
    G.stone.push(kit.box(3.66, 0.32, 2.36, chx, 25.0, chz));
  }

  // west and east pavilions (rectangles fitted to the OSM outline)
  const zJ = x => C[1] - Math.sqrt(RS * RS - (x - C[0]) ** 2);   // centre's south wall at a given x
  const WX = [-19.7, 5.1, -576.2, -545.0], EX = [53.25, 77.7, -577.5, -545.8];
  pavilion(WX[0], WX[1], WX[2], WX[3], -1, zJ(WX[1]));
  pavilion(EX[0], EX[1], EX[2], EX[3], 1, zJ(EX[0]));

  // ---------------------------------------------------------------- curved centre range
  const CT = { top: 12.0, frieze: 10.9 };
  const S = arc(RS, -1), N = arc(RN, 1);
  const sA = RS * Math.asin((WX[1] - C[0]) / RS), sB = RS * Math.asin((EX[0] - C[0]) / RS);
  const nA = -RN * Math.asin((EX[0] - C[0]) / RN), nB = -RN * Math.asin((WX[1] - C[0]) / RN);

  // south (quad) facade: five tall paired windows, small windows between, ground windows, central door
  const sh = [];
  for (const pc of [0, -10.2, 10.2, -20.0, 20.0]) {
    const y0 = pc === 0 ? 4.62 : 4.95;
    sh.push(win(pc - 1.35, 2.2, y0, 10.2, { v: 2, h: 4, sill: pc !== 0 }), win(pc + 1.35, 2.2, y0, 10.2, { v: 2, h: 4, sill: pc !== 0 }));
    if (pc !== 0) sh.push(win(pc - 1.3, 2.0, 1.0, 2.6, { v: 1, h: 0 }), win(pc + 1.3, 2.0, 1.0, 2.6, { v: 1, h: 0 }));
  }
  for (const sc of [-5.1, 5.1, -15.1, 15.1]) sh.push(win(sc, 1.0, 4.95, 6.25, { v: 0, h: 1 }));
  sh.push(win(0, 3.8, 0, 3.4, { v: 3, h: 1, depth: 0.3, sill: false }));
  gridWall('brick', S, sA, sB, 0, CT.top, sh, { step: 2.0 });
  // north (Springfield Ave) facade: not photographed, inferred regular bays
  const nh = [];
  for (const pc of [-16, -8, 0, 8, 16]) {
    nh.push(win(pc - 1.3, 2.0, 4.95, 10.2, { v: 2, h: 4 }), win(pc + 1.3, 2.0, 4.95, 10.2, { v: 2, h: 4 }));
    nh.push(win(pc - 1.3, 2.0, 1.0, 2.6, { v: 1, h: 0 }), win(pc + 1.3, 2.0, 1.0, 2.6, { v: 1, h: 0 }));
  }
  for (const sc of [-4, 4, -12, 12]) nh.push(win(sc, 1.0, 4.95, 6.25, { v: 0, h: 1 }));
  gridWall('brick', N, nA, nB, 0, CT.top, nh, { step: 2.0 });

  for (const [p, a, b] of [[S, sA - 0.5, sB + 0.5], [N, nA - 0.5, nB + 0.5]]) {
    arcBand('stone', p, a, b, PAV.sc0, PAV.sc1, -0.3, 0.08);
    arcBand('stone', p, a, b, CT.frieze, 11.5, -0.3, 0.03);
    arcBand('stone', p, a, b, 11.5, 11.75, -0.3, 0.25);
    arcBand('stone', p, a, b, 11.75, CT.top, -0.3, 0.6);
  }
  arcBand('stone', S, sA - 0.3, -1.9, 0, 0.5, -0.2, 0.05); arcBand('stone', S, 1.9, sB + 0.3, 0, 0.5, -0.2, 0.05);
  arcBand('stone', N, nA - 0.3, nB + 0.3, 0, 0.5, -0.2, 0.05);

  // centre roof: two curved slopes meeting at a curved ridge; ends run into the pavilion hip roofs
  {
    const ye = 12.03, yr = 17.4, rs = RS - 0.65, rn = RN + 0.65, th0 = -0.47, th1 = 0.47, n = 34;
    const pt = (r, th, y) => [C[0] + r * Math.sin(th), y, C[1] - r * Math.cos(th)];
    for (let k = 0; k < n; k++) {
      const a = th0 + (th1 - th0) * k / n, b = th0 + (th1 - th0) * (k + 1) / n;
      quad('roof', pt(rs, a, ye), pt(rs, b, ye), pt(RM, b, yr), pt(RM, a, yr));
      quad('roof', pt(rn, b, ye), pt(rn, a, ye), pt(RM, a, yr), pt(RM, b, yr));
      quad('roof', pt(rs, a, ye - 0.22), pt(rs, b, ye - 0.22), pt(rs, b, ye), pt(rs, a, ye));
      quad('roof', pt(rn, b, ye - 0.22), pt(rn, a, ye - 0.22), pt(rn, a, ye), pt(rn, b, ye));
      beam('roof', pt(RM, a, yr + 0.06), pt(RM, b, yr + 0.06), 0.32, 0.18);
    }
    // glazed skylight band just above the south cornice
    const sl = (yr - ye) / (RM - rs), yAt = r => ye + (r - rs) * sl;
    const r1 = RS + 0.45, r2 = RS + 3.1, t0 = -0.285, t1 = 0.285, m = 28, lift = 0.12;
    for (let k = 0; k < m; k++) {
      const a = t0 + (t1 - t0) * k / m, b = t0 + (t1 - t0) * (k + 1) / m;
      quad('glass', pt(r1, a, yAt(r1) + lift), pt(r1, b, yAt(r1) + lift), pt(r2, b, yAt(r2) + lift), pt(r2, a, yAt(r2) + lift));
      beam('roof', pt(r1, a, yAt(r1) + lift + 0.03), pt(r2, a, yAt(r2) + lift + 0.03), 0.08, 0.1);
      beam('roof', pt(r1, a, yAt(r1) + lift), pt(r1, b, yAt(r1) + lift), 0.14, 0.26);
      beam('roof', pt(r2, a, yAt(r2) + lift), pt(r2, b, yAt(r2) + lift), 0.14, 0.26);
    }
    beam('roof', pt(r1, t1, yAt(r1) + lift + 0.03), pt(r2, t1, yAt(r2) + lift + 0.03), 0.08, 0.1);
  }

  // semicircular entrance porch with four columns and a balustraded balcony
  {
    const f = S(0), R = 3.0, cx = f.x - f.nx * 0.1, cz = f.z - f.nz * 0.1;
    const at = (r, a) => [cx + r * (Math.cos(a) * f.nx + Math.sin(a) * f.dx), cz + r * (Math.cos(a) * f.nz + Math.sin(a) * f.dz)];
    const halfRing = (r0, r1, n = 12) => {
      const o = []; for (let k = 0; k <= n; k++) o.push(at(r1, -Math.PI / 2 + Math.PI * k / n));
      if (r0 <= 0) return o;
      for (let k = n; k >= 0; k--) o.push(at(r0, -Math.PI / 2 + Math.PI * k / n));
      return o;
    };
    G.stone.push(kit.extrude(halfRing(0, R + 0.6), 0, 0.15), kit.extrude(halfRing(0, R + 0.25), 0.15, 0.3));
    for (const a of [-67.5, -22.5, 22.5, 67.5, -90, 90].map(v => v * Math.PI / 180)) {
      const [x, z] = at(R - 0.38, a);
      G.stone.push(kit.box(0.6, 0.28, 0.6, x, 0.3, z), kit.cyl(0.2, 0.24, 2.9, x, 0.58, z, 10), kit.box(0.62, 0.22, 0.62, x, 3.48, z));
      if (Math.abs(a) < 1.5) kit.collideCircle(x, z, 0.32, 3.7);
    }
    G.stone.push(kit.extrude(halfRing(0, R), 3.7, 4.12), kit.extrude(halfRing(0, R + 0.12), 4.12, 4.38));
    G.stone.push(kit.extrude(halfRing(R - 0.32, R - 0.05), 4.38, 4.5), kit.extrude(halfRing(R - 0.34, R - 0.03), 5.05, 5.2));
    const nb = 26;
    for (let k = 0; k <= nb; k++) { const [x, z] = at(R - 0.18, -Math.PI / 2 + 0.06 + (Math.PI - 0.12) * k / nb); G.stone.push(kit.cyl(0.055, 0.075, 0.55, x, 4.5, z, 6)); }
  }

  // ---------------------------------------------------------------- assemble
  for (const m of Object.keys(RAW)) if (RAW[m].length) {
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(RAW[m], 3)); g.computeVertexNormals(); G[m].push(g);
  }
  const group = new T.Group();
  for (const m of Object.keys(G)) if (G[m].length) group.add(kit.merge(G[m], MAT[m]));
  return { object: group };
}
