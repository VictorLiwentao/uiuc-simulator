// Grainger Engineering Library Information Center (opened 1994), closing the north side of the John Bardeen
// Engineering Quad. Post-modern Georgian in salmon-red brick with limestone trim, modelled from photos:
// - a concave (crescent) centre range facing the quad, concentric with the lawn, with tall paired windows, small
//   square windows between them, paired ground-floor windows, a long band of skylight glazing low on its standing-seam
//   roof, and a small semicircular entrance porch of white Tuscan columns carrying a plain entablature and an
//   ornamental railing (the wall just west of it is left clear for the Grainger Bob statue on his bench);
// - two end pavilions with steep standing-seam hipped roofs in grey-green metal, a big eyebrow (lunette) window
//   with a bronze frame in each roof, tall brick chimneys with stone caps, a diamond (diaper) lattice of dark
//   headers over the upper walls, a deep three-arch loggia at the foot of each quad front (open at both ends),
//   glazed segmental arches on the other sides and a round oculus on the short return toward the crescent;
// - limestone base course and string course, and a white frieze and cornice under the eaves all round.
// The Springfield Avenue (north) side and the outer ends are inferred in the same language.

export const meta = {
  name: 'Grainger Engineering Library',
  osm: ['w137624140'],
  flyover: { r: 92, h: 30, y: 11, a0: -0.45, center: [29.2, -556] },
};

export function build(kit) {
  const T = kit.THREE, V3 = T.Vector3;

  // ---------------------------------------------------------------- buckets (geometries + raw triangles with tints)
  const mk = () => ({ g: [], p: [], c: [] });
  const BR = mk(), TR = mk(), GL = mk(), RF = mk();          // brick, limestone/white trim, glass, metal roof + bronze
  const ONE = [1, 1, 1];
  const K = {
    lat: [0.38, 0.33, 0.33],        // dark diaper headers
    ring: [0.9, 0.84, 0.83],       // rowlock arch rings
    soffit: [0.6, 0.56, 0.55],
    chim: [1.0, 0.94, 0.92],
    lime: [0.93, 0.91, 0.86],       // limestone courses (the frieze and window frames stay white)
    shade: [0.7, 0.69, 0.67],
    bronze: [0.3, 0.26, 0.23],     // dark bronze frames (roof bucket)
  };
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const crs = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  function tri(M, a, b, c, col = ONE, hint) {
    if (hint && dot(crs(sub(b, a), sub(c, a)), hint) < 0) M.p.push(...a, ...c, ...b); else M.p.push(...a, ...b, ...c);
    M.c.push(...col, ...col, ...col);
  }
  const quad = (M, a, b, c, d, col, hint) => { tri(M, a, b, c, col, hint); tri(M, a, c, d, col, hint); };
  function add(M, g, col = ONE) {
    if (g.index) g = g.toNonIndexed();
    if (!g.attributes.normal) g.computeVertexNormals();
    if (col !== ONE) { const n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set(col, i * 3); g.setAttribute('color', new T.BufferAttribute(a, 3)); }
    M.g.push(g); return g;
  }
  const box = (M, w, h, d, x, y, z, col) => add(M, kit.box(w, h, d, x, y, z), col);
  function beam(M, a, b, w, h, col) {
    const A = new V3(...a), Bv = new V3(...b), g = new T.BoxGeometry(w, h, A.distanceTo(Bv));
    g.applyMatrix4(new T.Matrix4().lookAt(A, Bv, new V3(0, 1, 0)));
    g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
    add(M, g, col);
  }

  // ---------------------------------------------------------------- facade paths
  // A path maps u (metres along the facade, increasing to the right seen from outside) to a point and its frame:
  // dir (dx, dz) along the facade and n (nx, nz) the outward normal, with dir x up = n.
  const C = [29.15, -488.1];                       // centre of the crescent, on the quad lawn
  const RS = 69.0, RN = 91.6, RM = (RS + RN) / 2;  // south wall, north wall and ridge radii
  const line = (ax, az, nx, nz) => u => ({ x: ax + nz * u, z: az - nx * u, dx: nz, dz: -nx, nx, nz });
  const arc = (R, out) => u => {
    const th = out > 0 ? -u / R : u / R, s = Math.sin(th), c = Math.cos(th);
    const nx = out > 0 ? s : -s, nz = out > 0 ? -c : c;
    return { x: C[0] + R * s, z: C[1] - R * c, dx: nz, dz: -nx, nx, nz };
  };
  const P = (f, y, d = 0) => [f.x + f.nx * d, y, f.z + f.nz * d];
  const Q = (path, u, y, d = 0) => P(path(u), y, d);
  const nrm = f => [f.nx, 0, f.nz];
  const basis = (path, d = 0) => { const f = path(0); return new T.Matrix4().makeBasis(new V3(f.dx, 0, f.dz), new V3(0, 1, 0), new V3(f.nx, 0, f.nz)).setPosition(f.x + f.nx * d, 0, f.z + f.nz * d); };
  const v2 = pts => pts.map(([u, y]) => new T.Vector2(u, y));
  // flat polygon (u, y) on a straight path, d in front of the face
  function flat(M, path, pts, d, col, holes = []) {
    const sh = new T.Shape(v2(pts)); for (const h of holes) sh.holes.push(new T.Path(v2(h)));
    const g = new T.ShapeGeometry(sh); g.applyMatrix4(basis(path, d)); return add(M, g, col);
  }
  // box in a facade frame: u0..u1 along, y0..y1 up, d0..d1 out from the face
  function fb(M, path, u0, u1, y0, y1, d0, d1, col) {
    const uc = (u0 + u1) / 2, f = path(uc), dc = (d0 + d1) / 2;
    add(M, kit.box(u1 - u0, y1 - y0, d1 - d0, f.x + f.nx * dc, y0, f.z + f.nz * dc, Math.atan2(-f.dz, f.dx)), col);
  }
  // solid wall slab of thickness t behind a straight face, from a (u, y) outline (with optional holes)
  function thick(M, path, outline, t, col, holes = []) {
    const sh = new T.Shape(v2(outline)); for (const h of holes) sh.holes.push(new T.Path(v2(h)));
    const g = new T.ExtrudeGeometry(sh, { depth: t, bevelEnabled: false, curveSegments: 1 });
    g.translate(0, 0, -t); g.applyMatrix4(basis(path)); return add(M, g, col);
  }
  const rect = (u0, u1, y0, y1) => [[u0, y0], [u1, y0], [u1, y1], [u0, y1]];
  const archGeo = (a, b, spring, rise) => { const hw = (b - a) / 2, R = (hw * hw + rise * rise) / (2 * rise); return { mid: (a + b) / 2, R, cy: spring + rise - R }; };
  function segArc(a, b, spring, rise, n = 10) {      // segmental arch from (a, spring) over the top to (b, spring)
    const { mid, R, cy } = archGeo(a, b, spring, rise), al = Math.atan2(spring - cy, (b - a) / 2), out = [];
    for (let k = 0; k <= n; k++) { const p = Math.PI - al - (Math.PI - 2 * al) * k / n; out.push([mid + R * Math.cos(p), cy + R * Math.sin(p)]); }
    return out;
  }
  const archPts = (a, b, y0, spring, rise) => [[a, y0], [b, y0], ...segArc(a, b, spring, rise).reverse()];
  const circlePts = (cu, cy, r, n = 18) => Array.from({ length: n }, (_, k) => [cu + r * Math.cos(2 * Math.PI * k / n), cy + r * Math.sin(2 * Math.PI * k / n)]);
  // wall outline with segmental arches open to the ground
  function comb(u0, u1, H, arches) {
    const pts = [[u0, 0]];
    for (const a of arches) pts.push([a.a, 0], [a.a, a.spring], ...segArc(a.a, a.b, a.spring, a.rise).slice(1, -1), [a.b, a.spring], [a.b, 0]);
    pts.push([u1, 0], [u1, H], [u0, H]);
    return pts;
  }
  // rowlock ring of headers round a segmental arch, slightly proud of the face
  function archRing(path, a, b, spring, rise, w, col = K.ring) {
    const { mid, R, cy } = archGeo(a, b, spring, rise), inner = segArc(a, b, spring, rise, 12);
    const outer = inner.map(([u, y]) => { const du = u - mid, dy = y - cy, l = Math.hypot(du, dy); return [mid + du * (R + w) / l, cy + dy * (R + w) / l]; });
    flat(BR, path, [...outer, ...inner.reverse()], 0.03, col);
  }

  // Flat brick face on a straight path with polygon openings; each gets reveals (depth D) and glass at the back.
  function face(path, u0, u1, y0, y1, holes = []) {
    flat(BR, path, rect(u0, u1, y0, y1), 0, ONE, holes.map(h => h.pts));
    for (const h of holes) {
      const p = h.pts, n = p.length, D = h.depth ?? 0.24;
      let cu = 0, cy = 0; for (const [u, y] of p) { cu += u; cy += y; } cu /= n; cy /= n;
      for (let i = 0; i < n; i++) {
        const a = p[i], b = p[(i + 1) % n], mu = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, f = path(mu);
        quad(BR, Q(path, a[0], a[1]), Q(path, b[0], b[1]), Q(path, b[0], b[1], -D), Q(path, a[0], a[1], -D), ONE, [f.dx * (cu - mu), cy - my, f.dz * (cu - mu)]);
      }
      if (h.glass !== false) flat(GL, path, p, -D);
    }
  }
  // Wall surface on any path (arcs too) with rectangular openings: reveals, recessed glass, frames and sills.
  function gridWall(path, uA, uB, yA, yB, holes, step = 0) {
    const uniq = a => [...new Set(a.map(v => Math.round(v * 1e4) / 1e4))].sort((p, q) => p - q);
    let us = [uA, uB]; holes.forEach(h => us.push(h.u0, h.u1));
    if (step) for (let u = uA + step; u < uB - 0.3; u += step) if (!holes.some(h => u > h.u0 - 0.3 && u < h.u1 + 0.3)) us.push(u);
    us = uniq(us).filter(u => u > uA - 1e-3 && u < uB + 1e-3); us[0] = uA; us[us.length - 1] = uB;
    let ys = [yA, yB]; holes.forEach(h => ys.push(h.y0, h.y1));
    ys = uniq(ys).filter(y => y > yA - 1e-3 && y < yB + 1e-3); ys[0] = yA; ys[ys.length - 1] = yB;
    for (let i = 0; i < us.length - 1; i++) {
      const fa = path(us[i]), fb_ = path(us[i + 1]), uc = (us[i] + us[i + 1]) / 2, hn = nrm(path(uc));
      let start = null;
      for (let j = 0; j < ys.length - 1; j++) {
        const yc = (ys[j] + ys[j + 1]) / 2;
        const inHole = holes.some(h => uc > h.u0 && uc < h.u1 && yc > h.y0 && yc < h.y1);
        if (!inHole && start === null) start = ys[j];
        const last = j === ys.length - 2;
        if (start !== null && (inHole || last)) {
          const e = inHole ? ys[j] : ys[j + 1];
          quad(BR, P(fa, start), P(fb_, start), P(fb_, e), P(fa, e), ONE, hn);
          start = null;
        }
      }
    }
    for (const h of holes) {
      const dp = h.depth ?? 0.24, fa = path(h.u0), fb_ = path(h.u1);
      quad(BR, P(fa, h.y0), P(fa, h.y0, -dp), P(fa, h.y1, -dp), P(fa, h.y1), ONE, [fa.dx, 0, fa.dz]);
      quad(BR, P(fb_, h.y0), P(fb_, h.y1), P(fb_, h.y1, -dp), P(fb_, h.y0, -dp), ONE, [-fb_.dx, 0, -fb_.dz]);
      if (h.y0 > yA + 0.01) quad(BR, P(fa, h.y0), P(fb_, h.y0), P(fb_, h.y0, -dp), P(fa, h.y0, -dp), ONE, [0, 1, 0]);
      quad(BR, P(fa, h.y1), P(fa, h.y1, -dp), P(fb_, h.y1, -dp), P(fb_, h.y1), ONE, [0, -1, 0]);
      quad(GL, P(fa, h.y0, -dp), P(fb_, h.y0, -dp), P(fb_, h.y1, -dp), P(fa, h.y1, -dp), ONE, nrm(path((h.u0 + h.u1) / 2)));
      if (h.dress !== false) dress(path, h.u0, h.u1, h.y0, h.y1, dp, h.v ?? 1, h.h ?? 1, h.sill ?? h.y0 > 0.4);
    }
  }
  const win = (u, w, y0, y1, o = {}) => ({ u0: u - w / 2, u1: u + w / 2, y0, y1, ...o });
  // white window frame, glazing bars and a limestone sill, in the plane of the window centre
  function dress(path, u0, u1, y0, y1, D, v, h, sill = true, M = TR, col = ONE, rails = null) {
    const uc = (u0 + u1) / 2, f = path(uc), w = u1 - u0;
    const L = (u, y, d) => [f.x + f.dx * (u - uc) + f.nx * d, y, f.z + f.dz * (u - uc) + f.nz * d];
    const q = (a0, a1, b0, b1, d) => quad(M, L(a0, b0, d), L(a1, b0, d), L(a1, b1, d), L(a0, b1, d), col, nrm(f));
    const fd = -D + 0.035, bd = -D + 0.05, t = 0.08, m = 0.05;
    q(u0, u0 + t, y0, y1, fd); q(u1 - t, u1, y0, y1, fd); q(u0 + t, u1 - t, y0, y0 + t, fd); q(u0 + t, u1 - t, y1 - t, y1, fd);
    for (let k = 1; k <= v; k++) { const u = u0 + w * k / (v + 1); q(u - m / 2, u + m / 2, y0 + t, y1 - t, bd); }
    for (const y of rails || Array.from({ length: h }, (_, k) => y0 + (y1 - y0) * (k + 1) / (h + 1))) q(u0 + t, u1 - t, y - m / 2, y + m / 2, bd);
    if (sill) fb(TR, path, u0 - 0.1, u1 + 0.1, y0 - 0.12, y0, -0.06, 0.08, K.lime);
  }
  // glazing bars, transom and sill for a glazed segmental arch on a straight path
  function archDress(path, a, b, y0, spring, rise, D, nv = 3) {
    const { mid, R, cy } = archGeo(a, b, spring, rise), top = u => cy + Math.sqrt(Math.max(0, R * R - (u - mid) ** 2));
    const hn = nrm(path(mid)), fd = -D + 0.04;
    const q = (u0, u1, b0, b1) => quad(TR, Q(path, u0, b0, fd), Q(path, u1, b0, fd), Q(path, u1, b1, fd), Q(path, u0, b1, fd), ONE, hn);
    for (let k = 1; k <= nv; k++) { const u = a + (b - a) * k / (nv + 1); q(u - 0.04, u + 0.04, y0, top(u) - 0.02); }
    q(a + 0.02, b - 0.02, spring - 0.05, spring + 0.05);
    q(a + 0.02, b - 0.02, y0, y0 + 0.08);
    fb(TR, path, a - 0.1, b + 0.1, y0 - 0.12, y0, -0.06, 0.08, K.lime);
  }

  // Diaper lattice of dark headers on a straight face. Crossings sit on u = k * sx at y = yA, so faces whose width
  // is a whole number of sx meet the next face at a crossing. Clipped around openings (rects and circles).
  function lattice(path, uA, uB, yA, yB, excl, sx, hd = 1.5) {
    const m = hd / sx, hw = 0.06, dd = 0.03, H = yB - yA;
    for (const s of [1, -1]) {
      const k0 = Math.floor((uA - H / m) / sx) - 1, k1 = Math.ceil((uB + H / m) / sx) + 1;
      for (let k = k0; k <= k1; k++) {
        const ui = k * sx, yf = u => yA + s * m * (u - ui);
        let iv = [[Math.max(uA, s > 0 ? ui : ui - H / m), Math.min(uB, s > 0 ? ui + H / m : ui)]].filter(([a, b]) => b - a > 0.05);
        for (const e of excl) {
          let lo, hi;
          if (e.r) {      // circle: solve (u - cu)^2 + (yf(u) - cy)^2 = r^2
            const c0 = yA - s * m * ui - e.cy, A = 1 + m * m, Bq = 2 * (s * m * c0 - e.cu), Cq = e.cu * e.cu + c0 * c0 - e.r * e.r, disc = Bq * Bq - 4 * A * Cq;
            if (disc <= 0) continue;
            lo = (-Bq - Math.sqrt(disc)) / (2 * A); hi = (-Bq + Math.sqrt(disc)) / (2 * A);
          } else {
            lo = s > 0 ? ui + (e.y0 - yA) / m : ui - (e.y1 - yA) / m; hi = s > 0 ? ui + (e.y1 - yA) / m : ui - (e.y0 - yA) / m;
            lo = Math.max(lo, e.u0); hi = Math.min(hi, e.u1);
          }
          if (hi <= lo) continue;
          const nv = [];
          for (const [a, b] of iv) { if (hi <= a || lo >= b) { nv.push([a, b]); continue; } if (lo > a) nv.push([a, lo]); if (hi < b) nv.push([hi, b]); }
          iv = nv.filter(([a, b]) => b - a > 0.3);
        }
        for (const [a, b] of iv) quad(BR, Q(path, a, yf(a) - hw, dd), Q(path, b, yf(b) - hw, dd), Q(path, b, yf(b) + hw, dd), Q(path, a, yf(a) + hw, dd), K.lat, nrm(path(a)));
      }
    }
  }
  // curved band (string course, frieze, cornice) on a path: front at d1, back at d0
  function arcBand(M, path, uA, uB, y0, y1, d0, d1, col, step = 1.6) {
    const n = Math.max(1, Math.ceil((uB - uA) / step));
    for (let k = 0; k < n; k++) {
      const fa = path(uA + (uB - uA) * k / n), fb_ = path(uA + (uB - uA) * (k + 1) / n), hn = nrm(path(uA + (uB - uA) * (k + 0.5) / n));
      quad(M, P(fa, y0, d1), P(fb_, y0, d1), P(fb_, y1, d1), P(fa, y1, d1), col, hn);
      quad(M, P(fa, y1, d1), P(fb_, y1, d1), P(fb_, y1, d0), P(fa, y1, d0), col, [0, 1, 0]);
      quad(M, P(fa, y0, d1), P(fa, y0, d0), P(fb_, y0, d0), P(fb_, y0, d1), col, [0, -1, 0]);
    }
  }
  // standing seam: a low triangular rib from p to q on a roof face with normal n; s points across the seam
  function rib(p, q, n, s, w = 0.05, h = 0.05) {
    const o = (v, k, up) => [v[0] + s[0] * w * k + n[0] * up, v[1] + s[1] * w * k + n[1] * up, v[2] + s[2] * w * k + n[2] * up];
    quad(RF, o(p, -1, 0.005), o(q, -1, 0.005), o(q, 0, h), o(p, 0, h), ONE, [n[0] - s[0], n[1] - s[1], n[2] - s[2]]);
    quad(RF, o(p, 1, 0.005), o(p, 0, h), o(q, 0, h), o(q, 1, 0.005), ONE, [n[0] + s[0], n[1] + s[1], n[2] + s[2]]);
  }
  const unit = v => { const l = Math.hypot(...v); return v.map(x => x / l); };

  // ---------------------------------------------------------------- levels
  const L = { base: 0.45, sc0: 3.62, sc1: 3.98, wall0: 3.8, fr0: 11.8, fr1: 12.75, co1: 12.95, eave: 13.25 };
  const OV = 0.62, SEAM = 0.85;
  // Roofs are bell-cast: a gentle kick at the eaves, then steep. Pavilions: 0.5 for the first 3.2 m, then 0.95.
  const TB = 3.2, S1 = 0.5, S2 = 0.95;
  const hR = t => L.eave + S1 * Math.min(t, TB) + S2 * Math.max(0, t - TB);
  const tR = y => y <= L.eave + S1 * TB ? (y - L.eave) / S1 : TB + (y - L.eave - S1 * TB) / S2;
  const midY = [5.0, 6.8], upY = [8.0, 11.3];
  const zJ = x => C[1] - Math.sqrt(RS * RS - (x - C[0]) ** 2);   // crescent south wall at x
  const zN = x => C[1] - Math.sqrt(RN * RN - (x - C[0]) ** 2);   // crescent north wall at x
  const PAVS = [];
  const hP = (x, z) => {                                         // pavilion roof height over (x, z)
    let h = -1e9;
    for (const p of PAVS) if (x > p.X0 && x < p.X1 && z > p.Z0 && z < p.Z1) h = Math.max(h, hR(Math.min(x - p.X0, p.X1 - x, z - p.Z0, p.Z1 - z)));
    return h;
  };

  // ---------------------------------------------------------------- end pavilions
  const LB = 13.52, LR = 3.0, LO = 3.4, LF = 0.28;              // lunette: base, glass and hood radii, plane
  function lunette(path, uc) {
    const half = (r, n = 16) => Array.from({ length: n + 1 }, (_, k) => [uc + r * Math.cos(Math.PI * k / n), LB + r * Math.sin(Math.PI * k / n)]);
    flat(GL, path, half(LR), LF - 0.16);
    flat(RF, path, [...half(LO), ...half(LR).reverse()], LF, K.bronze);
    const hi = half(LR), ho = half(LO, 14), f = path(uc), dir = [f.dx, 0, f.dz];
    for (let k = 0; k < hi.length - 1; k++) {
      const p = hi[k], q = hi[k + 1], mu = (p[0] + q[0]) / 2 - uc, my = (p[1] + q[1]) / 2 - LB;
      quad(RF, Q(path, p[0], p[1], LF), Q(path, q[0], q[1], LF), Q(path, q[0], q[1], LF - 0.16), Q(path, p[0], p[1], LF - 0.16), K.bronze, [-dir[0] * mu, -my, -dir[2] * mu]);
    }
    for (let k = 0; k < ho.length - 1; k++) {      // the eyebrow: a half barrel of roof metal running back into the roof
      const p = ho[k], q = ho[k + 1], mu = (p[0] + q[0]) / 2 - uc, my = (p[1] + q[1]) / 2 - LB;
      quad(RF, Q(path, p[0], p[1], LF), Q(path, p[0], p[1], -6.4), Q(path, q[0], q[1], -6.4), Q(path, q[0], q[1], LF), ONE, [dir[0] * mu, my, dir[2] * mu]);
    }
    // ribs along the barrel
    for (let k = 1; k < 8; k++) {
      const a = Math.PI * k / 8, n = [dir[0] * Math.cos(a), Math.sin(a), dir[2] * Math.cos(a)], s = [dir[0] * -Math.sin(a), Math.cos(a), dir[2] * -Math.sin(a)];
      const pu = uc + LO * Math.cos(a), py = LB + LO * Math.sin(a);
      rib(Q(path, pu, py, LF - 0.05), Q(path, pu, py, -3.0 - 2.4 * Math.sin(a)), n, s, 0.04, 0.04);
    }
    // white glazing bars and a stone ledge
    const bd = LF - 0.12;
    for (const du of [-2.25, -1.5, -0.75, 0, 0.75, 1.5, 2.25]) {
      const top = LB + Math.sqrt(LR * LR - du * du);
      quad(TR, Q(path, uc + du - 0.03, LB, bd), Q(path, uc + du + 0.03, LB, bd), Q(path, uc + du + 0.03, top, bd), Q(path, uc + du - 0.03, top, bd), ONE, nrm(f));
    }
    for (const dy of [1.05, 2.1]) {
      const hwid = Math.sqrt(LR * LR - dy * dy);
      quad(TR, Q(path, uc - hwid, LB + dy - 0.03, bd), Q(path, uc + hwid, LB + dy - 0.03, bd), Q(path, uc + hwid, LB + dy + 0.03, bd), Q(path, uc - hwid, LB + dy + 0.03, bd), ONE, nrm(f));
    }
    fb(TR, path, uc - LO - 0.2, uc + LO + 0.2, L.eave - 0.02, LB, -0.4, LF + 0.1);
  }

  function hipRoof(x0, x1, z0, z1) {
    const X0 = x0 - OV, X1 = x1 + OV, Z0 = z0 - OV, Z1 = z1 + OV, hw = (X1 - X0) / 2, cx = (X0 + X1) / 2, cz = (Z0 + Z1) / 2;
    const ye = L.eave, yt = hR(hw);
    PAVS.push({ X0, X1, Z0, Z1 });
    const cnr = t => { const y = hR(t); return [[X0 + t, y, Z1 - t], [X1 - t, y, Z1 - t], [X1 - t, y, Z0 + t], [X0 + t, y, Z0 + t]]; };
    const E = cnr(0), Bk = cnr(TB), Rn = [cx, yt, Z0 + hw], Rs = [cx, yt, Z1 - hw];
    const fn = s => [unit([0, 1, s]), unit([s, 1, 0]), unit([0, 1, -s]), unit([-s, 1, 0])];   // S, E, N, W faces
    const lo = fn(S1), up = fn(S2);
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; quad(RF, E[i], E[j], Bk[j], Bk[i], ONE, lo[i]); }
    tri(RF, Bk[0], Bk[1], Rs, ONE, up[0]); quad(RF, Bk[1], Bk[2], Rn, Rs, ONE, up[1]); tri(RF, Bk[2], Bk[3], Rn, ONE, up[2]); quad(RF, Bk[3], Bk[0], Rs, Rn, ONE, up[3]);
    // drip edge over the cornice
    const dn = (p, o, y) => [p[0] + Math.sign(p[0] - cx) * o, y, p[2] + Math.sign(p[2] - cz) * o];
    for (let i = 0; i < 4; i++) { const p = E[i], q = E[(i + 1) % 4]; quad(RF, dn(p, 0.03, ye - 0.05), dn(q, 0.03, ye - 0.05), dn(q, 0.03, ye + 0.04), dn(p, 0.03, ye + 0.04), ONE, [(p[0] + q[0]) / 2 - cx, 0, (p[2] + q[2]) / 2 - cz]); }
    // hip and ridge rolls
    const lift = p => [p[0], p[1] + 0.07, p[2]];
    for (const [p, q] of [[E[0], Bk[0]], [E[1], Bk[1]], [E[2], Bk[2]], [E[3], Bk[3]], [Bk[0], Rs], [Bk[1], Rs], [Bk[2], Rn], [Bk[3], Rn], [Rs, Rn]]) beam(RF, lift(p), lift(q), 0.2, 0.12);
    // standing seams, perpendicular to the eaves (kinked at the bell-cast); on the quad and Springfield faces
    // they start behind the lunette hood
    const seam = (Pt, t0, t1, n1, n2, s) => {
      if (t1 - t0 < 0.08) return;
      if (t0 < TB && t1 > TB) { rib(Pt(t0), Pt(TB), n1, s); rib(Pt(TB), Pt(t1), n2, s); } else rib(Pt(t0), Pt(t1), t1 <= TB ? n1 : n2, s);
    };
    const hood = u => LB + Math.sqrt(Math.max(0, (LO + 0.05) ** 2 - u * u));
    for (const [zE, sg, i] of [[Z1, -1, 0], [Z0, 1, 2]]) {
      for (let x = X0 + SEAM; x < X1 - SEAM * 0.5; x += SEAM) {
        const tH = Math.min(x - X0, X1 - x) - 0.03, t0 = Math.abs(x - cx) < LO + 0.05 ? tR(hood(x - cx)) + 0.02 : 0.02;
        seam(t => [x, hR(t), zE + sg * t], t0, tH, lo[i], up[i], [1, 0, 0]);
      }
    }
    for (const [xE, sg, i] of [[X0, 1, 3], [X1, -1, 1]]) {
      for (let z = Z0 + SEAM; z < Z1 - SEAM * 0.5; z += SEAM) {
        const tH = Math.min(z - Z0 - 0.03, Z1 - z - 0.03, hw);
        seam(t => [xE + sg * t, hR(t), z], 0.02, tH, lo[i], up[i], [0, 0, 1]);
      }
    }
    return { cx, cz, yt };
  }

  function pavilion(x0, x1, z0, z1, side) {
    const W = x1 - x0, D = z1 - z0, uc = W / 2;
    const S = line(x0, z1, 0, 1), N = line(x1, z0, 0, -1), Wf = line(x0, z0, -1, 0), Ef = line(x1, z1, 1, 0);
    const outer = side < 0 ? Wf : Ef, inner = side < 0 ? Ef : Wf;
    const oU = k => side < 0 ? D - k : k, iU = k => side < 0 ? k : D - k;    // k = distance from the south corner
    const kU = (fn, k0, k1) => { const a = fn(k0), b = fn(k1); return [Math.min(a, b), Math.max(a, b)]; };
    const xi = side < 0 ? x1 : x0, ret = z1 - zJ(xi), nStrip = zN(xi) - z0;
    const sxW = W / Math.round(W / 1.8), sxD = D / Math.round(D / 1.8);
    const yL0 = L.sc1 + 0.02, yL1 = L.fr0 - 0.06;
    const wn = (u, w, [y0, y1], v, h) => ({ u0: u - w / 2, u1: u + w / 2, y0, y1, v, h });
    const ex = h => ({ u0: h.u0 - 0.15, u1: h.u1 + 0.15, y0: h.y0 - 0.25, y1: h.y1 + 0.14 });
    function upper(path, U0, U1, wins, sx, extra = []) {
      face(path, U0, U1, L.wall0, L.eave, [...wins.map(w => ({ pts: rect(w.u0, w.u1, w.y0, w.y1) })), ...extra.map(e => e.hole)]);
      wins.forEach(w => dress(path, w.u0, w.u1, w.y0, w.y1, 0.24, w.v, w.h));
      lattice(path, U0, U1, yL0, yL1, [...wins.map(ex), ...extra.map(e => e.ex)], sx);
    }
    const base = (path, u0, u1) => fb(TR, path, u0, u1, 0, L.base, -0.1, 0.06, K.lime);
    const frontWins = c => [wn(c - 1.25, 2.0, upY, 2, 4), wn(c + 1.25, 2.0, upY, 2, 4), wn(c - 1.25, 2.0, midY, 2, 1), wn(c + 1.25, 2.0, midY, 2, 1), wn(c - 6.3, 1.0, midY, 1, 2), wn(c + 6.3, 1.0, midY, 1, 2)];

    // --- quad front: three-arch loggia, two storeys of windows over a diaper lattice
    const LD = 5.2, LT = 0.6, endP = 2.2, inP = 2.0, aw = (W - 2 * endP - 2 * inP) / 3, SPR = 1.95, LC = 3.4;
    const arches = [0, 1, 2].map(i => ({ a: endP + i * (aw + inP), b: endP + i * (aw + inP) + aw, spring: SPR, rise: 0.85 }));
    thick(BR, S, comb(0, W, L.wall0, arches), LT);
    arches.forEach(a => archRing(S, a.a, a.b, a.spring, a.rise, 0.36));
    const piers = [[0, endP], [arches[0].b, arches[1].a], [arches[1].b, arches[2].a], [W - endP, W]];
    for (const [p0, p1] of piers) {
      fb(TR, S, p0 - (p0 > 0 ? 0.06 : 0.1), p1 + (p1 < W ? 0.06 : 0.1), 0, L.base, -LT - 0.06, 0.06, K.lime);
      kit.collideBox(x0 + (p0 + p1) / 2, z1 - LT / 2, p1 - p0, LT, 0, 4);
    }
    upper(S, 0, W, frontWins(uc), sxW);

    // loggia: back wall with glazed doors behind each arch, ceiling, paving
    const zb = z1 - LD, back = line(x0, zb, 0, 1);
    const shop = arches.map(a => { const m = (a.a + a.b) / 2; return { u0: m - 1.9, u1: m + 1.9, y0: 0.1, y1: 2.75 }; });
    face(back, LT - 0.02, W - LT + 0.02, 0, LC + 0.02, shop.map(s => ({ pts: rect(s.u0, s.u1, s.y0, s.y1), depth: 0.12 })));
    shop.forEach(s => dress(back, s.u0, s.u1, s.y0, s.y1, 0.12, 3, 0, false, RF, K.bronze, [2.15]));
    quad(TR, [x0 + LT, LC, zb], [x1 - LT, LC, zb], [x1 - LT, LC, z1 - LT], [x0 + LT, LC, z1 - LT], K.shade, [0, -1, 0]);
    box(TR, W - 0.1, 0.03, LD - 0.05, x0 + uc, 0, z1 - LD / 2, K.shade);
    kit.collideBox(x0 + uc, (z0 + zb) / 2, W, zb - z0, 0, 14);

    // --- outer side: open arch into the loggia, three glazed arches, windows and lattice above
    const EA = [1.4, 4.6], ERISE = 0.75;
    {
      const [u0, u1] = kU(oU, 0, LD), [a, b] = kU(oU, EA[0], EA[1]);
      thick(BR, outer, comb(u0, u1, L.wall0, [{ a, b, spring: SPR, rise: ERISE }]), LT);
      archRing(outer, a, b, SPR, ERISE, 0.3);
      base(outer, u0, a); base(outer, b, u1);
      for (const [k0, k1] of [[0, EA[0]], [EA[1], LD]]) { const [p0, p1] = kU(oU, k0, k1), f = outer((p0 + p1) / 2); kit.collideBox(f.x - f.nx * LT / 2, f.z - f.nz * LT / 2, f.nx ? LT : p1 - p0, f.nx ? p1 - p0 : LT, 0, 4); }
    }
    {
      const [u0, u1] = kU(oU, LD, D), ks = [11.4, 19.8, 28.2].map(k => k / 31.2 * D);
      face(outer, u0, u1, 0, L.wall0, ks.map(k => ({ pts: archPts(oU(k) - 1.6, oU(k) + 1.6, 0.55, SPR, ERISE), depth: 0.3 })));
      ks.forEach(k => { archRing(outer, oU(k) - 1.6, oU(k) + 1.6, SPR, ERISE, 0.3); archDress(outer, oU(k) - 1.6, oU(k) + 1.6, 0.55, SPR, ERISE, 0.3); });
      base(outer, u0, u1);
      const kp = [11.4, 19.8].map(k => oU(k / 31.2 * D)), ksm = [4.0, D - 4.0].map(oU);
      upper(outer, 0, D, [...kp.flatMap(u => [wn(u - 1.25, 2.0, upY, 2, 4), wn(u + 1.25, 2.0, upY, 2, 4), wn(u - 1.25, 2.0, midY, 2, 1), wn(u + 1.25, 2.0, midY, 2, 1)]), ...ksm.map(u => wn(u, 1.0, midY, 1, 2))], sxD);
    }

    // --- Springfield (north) side: glazed arches under the same window pattern
    {
      const cs = arches.map(a => (a.a + a.b) / 2);
      face(N, 0, W, 0, L.wall0, cs.map(u => ({ pts: archPts(u - 1.8, u + 1.8, 0.55, SPR, 0.8), depth: 0.3 })));
      cs.forEach(u => { archRing(N, u - 1.8, u + 1.8, SPR, 0.8, 0.32); archDress(N, u - 1.8, u + 1.8, 0.55, SPR, 0.8, 0.3); });
      base(N, 0, W);
      upper(N, 0, W, frontWins(uc), sxW);
    }

    // --- inner return toward the crescent: arch at the loggia end (open on the west pavilion, glazed on the east,
    // as photographed), an oculus above it; and on the east pavilion a narrow strip north of the crescent
    {
      const [u0, u1] = kU(iU, 0, LD), [a, b] = kU(iU, EA[0], EA[1]), [r0, r1] = kU(iU, LD, ret), oc = iU(3.0);
      if (side < 0) {
        thick(BR, inner, comb(u0, u1, L.wall0, [{ a, b, spring: SPR, rise: ERISE }]), LT);
        for (const [k0, k1] of [[0, EA[0]], [EA[1], LD]]) { const [p0, p1] = kU(iU, k0, k1), f = inner((p0 + p1) / 2); kit.collideBox(f.x - f.nx * LT / 2, f.z - f.nz * LT / 2, LT, p1 - p0, 0, 4); }
      } else {
        const hole = archPts(a, b, 0.55, SPR, ERISE);
        thick(BR, inner, rect(u0, u1, 0, L.wall0), LT, ONE, [hole]);
        flat(GL, inner, hole, -0.3);
        archDress(inner, a, b, 0.55, SPR, ERISE, 0.3);
        const f = inner((u0 + u1) / 2); kit.collideBox(f.x - f.nx * LT / 2, f.z - f.nz * LT / 2, LT, u1 - u0, 0, 4);
      }
      archRing(inner, a, b, SPR, ERISE, 0.3);
      base(inner, u0, a); base(inner, b, u1);
      face(inner, r0, r1, 0, L.wall0, []); base(inner, r0, r1);
      const [q0, q1] = kU(iU, 0, ret), OR = 0.76, OY = 9.3;
      upper(inner, q0, q1, [], sxD, [{ hole: { pts: circlePts(oc, OY, OR), depth: 0.22 }, ex: { cu: oc, cy: OY, r: OR + 0.36 } }]);
      // rowlock ring and a cross of white glazing bars
      flat(BR, inner, circlePts(oc, OY, OR + 0.3), 0.03, K.ring, [circlePts(oc, OY, OR).reverse()]);
      for (const [du, dy, w, h] of [[0, 0, 0.06, 2 * OR], [0, 0, 2 * OR, 0.06]]) flat(TR, inner, rect(oc + du - w / 2, oc + du + w / 2, OY + dy - h / 2, OY + dy + h / 2), -0.18);
      if (nStrip > 0.05) { const [s0, s1] = kU(iU, D - nStrip, D); face(inner, s0, s1, 0, L.eave, []); base(inner, s0, s1); }
    }

    // --- limestone string course, white frieze and two-step cornice wrapping the pavilion
    const ringR = [[x0, z1], [x1, z1], [x1, z0], [x0, z0]];
    add(TR, kit.extrude(kit.offset(ringR, 0.08), L.sc0, L.sc1), K.lime);
    add(TR, kit.extrude(kit.offset(ringR, 0.11), L.fr0, L.fr0 + 0.12));
    add(TR, kit.extrude(kit.offset(ringR, 0.06), L.fr0 + 0.12, L.fr1));
    add(TR, kit.extrude(kit.offset(ringR, 0.27), L.fr1, L.co1));
    add(TR, kit.extrude(kit.offset(ringR, OV), L.co1, L.eave));

    // --- roof, lunettes (quad and Springfield faces), chimney on the ridge
    const hr = hipRoof(x0, x1, z0, z1);
    lunette(S, uc); lunette(N, uc);
    const cx = hr.cx, cz = hr.cz;
    box(BR, 3.1, 28.0 - 19.5, 2.0, cx, 19.5, cz, K.chim);
    box(BR, 3.34, 0.26, 2.24, cx, 26.9, cz, K.chim);
    box(TR, 3.22, 0.2, 2.12, cx, 25.9, cz, K.lime);
    box(TR, 3.5, 0.3, 2.4, cx, 28.0, cz, K.lime);
    box(TR, 3.0, 0.12, 1.9, cx, 28.3, cz, K.lime);
  }

  const WX = [-19.7, 5.1, zN(5.1), -545.0], EX = [53.25, 77.7, -577.4, -545.8];
  pavilion(WX[0], WX[1], WX[2], WX[3], -1);
  pavilion(EX[0], EX[1], EX[2], EX[3], 1);

  // ---------------------------------------------------------------- curved centre range
  const S = arc(RS, -1), N = arc(RN, 1);
  const sA = RS * Math.asin((WX[1] - C[0]) / RS), sB = RS * Math.asin((EX[0] - C[0]) / RS);
  const nA = -RN * Math.asin((EX[0] - C[0]) / RN), nB = -RN * Math.asin((WX[1] - C[0]) / RN);
  const PCS = [0, -10.0, 10.0, -19.6, 19.6], SMALL = [-5.0, 5.0, -14.8, 14.8];
  function crescentWins() {
    const o = [];
    for (const pc of PCS) {
      o.push(win(pc - 1.22, 2.0, 5.0, 10.4, { v: 2, h: 5 }), win(pc + 1.22, 2.0, 5.0, 10.4, { v: 2, h: 5 }));
      if (pc !== 0) o.push(win(pc - 1.22, 2.0, 0.95, 2.8, { v: 1, h: 1 }), win(pc + 1.22, 2.0, 0.95, 2.8, { v: 1, h: 1 }));
    }
    for (const sc of SMALL) o.push(win(sc, 1.0, 5.0, 6.4, { v: 1, h: 1 }));
    return o;
  }
  // quad (south) front, with the porch door at the middle; Springfield (north) front with a plainer door
  gridWall(S, sA, sB, 0, L.eave, [...crescentWins(), win(0, 2.6, 0, 3.3, { depth: 0.42, dress: false }), win(4.7, 1.15, 0.6, 3.1, { v: 1, h: 2 })], 2.0);
  gridWall(N, nA, nB, 0, L.eave, [...crescentWins(), win(0, 2.4, 0, 3.0, { depth: 0.38, dress: false })], 2.0);
  // bronze door frames: two pairs of doors under a transom
  for (const [p, hw, yt, dp] of [[S, 1.3, 3.3, 0.42], [N, 1.2, 3.0, 0.38]]) {
    dress(p, -hw, hw, 0, yt, dp, 3, 0, false, RF, K.bronze, [yt - 0.75]);
    for (const u of [-hw / 2, hw / 2]) fb(RF, p, u - 0.02, u + 0.02, 0.95, 1.05, -dp + 0.05, -dp + 0.12, K.bronze);
  }
  // north door: limestone surround with a flat hood
  fb(TR, N, -1.62, -1.2, 0, 3.0, -0.02, 0.12, K.lime); fb(TR, N, 1.2, 1.62, 0, 3.0, -0.02, 0.12, K.lime);
  fb(TR, N, -1.75, 1.75, 3.0, 3.42, -0.02, 0.16, K.lime); fb(TR, N, -1.9, 1.9, 3.42, 3.56, -0.02, 0.3, K.lime);
  for (const [p, a, b] of [[S, sA, sB], [N, nA, nB]]) {
    arcBand(TR, p, a, b, L.sc0, L.sc1, -0.3, 0.08, K.lime);
    arcBand(TR, p, a, b, L.fr0, L.fr0 + 0.12, -0.3, 0.11);
    arcBand(TR, p, a, b, L.fr0 + 0.12, L.fr1, -0.3, 0.06);
    arcBand(TR, p, a, b, L.fr1, L.co1, -0.3, 0.27);
    arcBand(TR, p, a, b, L.co1, L.eave, -0.3, OV);
  }
  arcBand(TR, S, sA, -1.32, 0, L.base, -0.2, 0.06, K.lime); arcBand(TR, S, 1.32, sB, 0, L.base, -0.2, 0.06, K.lime);
  arcBand(TR, N, nA, -1.65, 0, L.base, -0.2, 0.06, K.lime); arcBand(TR, N, 1.65, nB, 0, L.base, -0.2, 0.06, K.lime);

  // roof: two bell-cast conical slopes meeting at a curved ridge; the ends run into the pavilion hip roofs
  const CRB = 3.0, YR = 21.0, rs = RS - OV, rn = RN + OV;
  const sC = (YR - L.eave - S1 * CRB) / (RM - rs - CRB);
  const prof = t => L.eave + S1 * Math.min(t, CRB) + sC * Math.max(0, t - CRB);
  {
    const ye = L.eave, th0 = -0.47, th1 = 0.47, n = 44;
    const pt = (r, th, y) => [C[0] + r * Math.sin(th), y, C[1] - r * Math.cos(th)];
    const hC = r => r <= RM ? prof(r - rs) : prof(rn - r);
    const rings = [rs, rs + CRB, RM, rn - CRB, rn];
    for (let k = 0; k < n; k++) {
      const a = th0 + (th1 - th0) * k / n, b = th0 + (th1 - th0) * (k + 1) / n, m = (a + b) / 2, sm = Math.sin(m), cm = Math.cos(m);
      for (let i = 0; i < 4; i++) {
        const r0 = rings[i], r1 = rings[i + 1], sl = (hC(r1) - hC(r0)) / (r1 - r0);     // + going up toward the ridge
        quad(RF, pt(r0, a, hC(r0)), pt(r0, b, hC(r0)), pt(r1, b, hC(r1)), pt(r1, a, hC(r1)), ONE, [-sm * sl, 1, cm * sl]);
      }
      for (const r of [rs, rn]) quad(RF, pt(r, a, ye - 0.05), pt(r, b, ye - 0.05), pt(r, b, ye + 0.04), pt(r, a, ye + 0.04), ONE, [sm * (r - RM), 0, -cm * (r - RM)]);
      // ridge roll
      const up = 0.09, w = 0.16;
      quad(RF, pt(RM - w, a, hC(RM - w) + 0.01), pt(RM - w, b, hC(RM - w) + 0.01), pt(RM, b, YR + up), pt(RM, a, YR + up), ONE, [-sm, 1, cm]);
      quad(RF, pt(RM + w, b, hC(RM + w) + 0.01), pt(RM + w, a, hC(RM + w) + 0.01), pt(RM, a, YR + up), pt(RM, b, YR + up), ONE, [sm, 1, -cm]);
    }
    // standing seams running down the slopes (skipped where the pavilion roofs cover them)
    const hidden = (p, q) => hP(p[0], p[2]) > p[1] + 0.1 && hP(q[0], q[2]) > q[1] + 0.1;
    for (const [rA, rB, rC, sgn] of [[rs, rs + CRB, RM, -1], [rn, rn - CRB, RM, 1]]) {
      const dth = SEAM / rA;
      for (let th = th0 + dth / 2; th < th1; th += dth) {
        const s = Math.sin(th), c = Math.cos(th);
        for (const [r0, r1] of [[rA, rB], [rB, rC]]) {
          const p = pt(r0, th, hC(r0) + 0.01), q = pt(r1, th, hC(r1) - 0.01);
          if (hidden(p, q)) continue;
          const sl = Math.abs((hC(r1) - hC(r0)) / (r1 - r0));
          rib(p, q, unit([sgn * s * sl, 1, -sgn * c * sl]), [c, 0, s]);
        }
      }
    }
    // a continuous glazed skylight band low on the quad slope, running between the pavilion roofs
    const r1 = rs + 0.6, r2 = rs + 2.75, cb = 0.14, RK = RS + 1.5;
    const G = (r, th, h) => pt(r, th, hC(r) + h);
    const covered = th => [r1, r2].some(r => { const q = G(r, th, cb); return hP(q[0], q[2]) > q[1] - 0.3; });
    let thE = 0; while (thE < th1 && !covered(thE + 0.9 / RK) && !covered(-thE - 0.9 / RK)) thE += 0.05 / RK;
    const np = Math.max(2, Math.round(2 * thE * RK / 1.25)), hn = th => [-Math.sin(th) * S1, 1, Math.cos(th) * S1];
    for (let k = 0; k < np; k++) {
      const a = -thE + 2 * thE * k / np, b = -thE + 2 * thE * (k + 1) / np, sm = Math.sin((a + b) / 2), cm = Math.cos((a + b) / 2);
      quad(TR, G(r1, a, cb), G(r1, b, cb), G(r2, b, cb), G(r2, a, cb), [0.45, 0.56, 0.57], hn((a + b) / 2));   // glass reads pale against the sky
      quad(RF, G(r1, a, 0), G(r1, b, 0), G(r1, b, cb + 0.03), G(r1, a, cb + 0.03), K.bronze, [-sm, 0, cm]);
      quad(RF, G(r2, b, 0), G(r2, a, 0), G(r2, a, cb + 0.03), G(r2, b, cb + 0.03), K.bronze, [sm, 0, -cm]);
      // glazing bars: one across each panel joint, one along the middle
      const e = 0.04 / RK;
      quad(RF, G(r1, a - e, cb + 0.025), G(r1, a + e, cb + 0.025), G(r2, a + e, cb + 0.025), G(r2, a - e, cb + 0.025), K.bronze, hn(a));
      const rm = (r1 + r2) / 2;
      quad(RF, G(rm - 0.035, a, cb + 0.02), G(rm - 0.035, b, cb + 0.02), G(rm + 0.035, b, cb + 0.02), G(rm + 0.035, a, cb + 0.02), K.bronze, hn((a + b) / 2));
    }
    for (const [th, sg] of [[-thE, -1], [thE, 1]]) {
      const c = Math.cos(th), s = Math.sin(th);
      quad(RF, G(r1, th, 0), G(r2, th, 0), G(r2, th, cb + 0.03), G(r1, th, cb + 0.03), K.bronze, [sg * c, 0, sg * s]);
    }
  }

  // semicircular entrance porch: white Tuscan columns, plain entablature, ornamental railing on top
  {
    const f = S(0), R0 = 3.0, ox = f.x - f.nx * 0.1, oz = f.z - f.nz * 0.1;
    const at = (r, a) => [ox + r * (Math.cos(a) * f.nx + Math.sin(a) * f.dx), oz + r * (Math.cos(a) * f.nz + Math.sin(a) * f.dz)];
    const halfRing = (r0, r1, n = 18) => {
      const o = []; for (let k = 0; k <= n; k++) o.push(at(r1, -Math.PI / 2 + Math.PI * k / n));
      if (r0 > 0) for (let k = n; k >= 0; k--) o.push(at(r0, -Math.PI / 2 + Math.PI * k / n));
      return o;
    };
    add(TR, kit.extrude(halfRing(0, R0 + 0.7), 0, 0.16), K.lime);
    add(TR, kit.extrude(halfRing(0, R0 + 0.36), 0.16, 0.32), K.lime);
    const prof = [[0.31, 0.32], [0.31, 0.44], [0.25, 0.55], [0.23, 0.64], [0.2, 3.24], [0.235, 3.3], [0.3, 3.44], [0.001, 3.46]].map(([r, y]) => new T.Vector2(r, y));
    for (let i = 0; i < 6; i++) {
      const a = (-78 + i * 31.2) * Math.PI / 180, [x, z] = at(R0 - 0.36, a);
      add(TR, new T.LatheGeometry(prof, 12).translate(x, 0, z));
      box(TR, 0.66, 0.14, 0.66, x, 3.46, z);
      kit.collideCircle(x, z, 0.32, 4);
    }
    add(TR, kit.extrude(halfRing(0, R0), 3.6, 4.42));
    add(TR, kit.extrude(halfRing(0, R0 + 0.18), 4.42, 4.56), K.lime);
    add(TR, kit.extrude(halfRing(0, R0 + 0.08), 4.56, 4.62));
    // railing: posts, rails and X panels
    const rr = R0 - 0.1, np = 14, y0 = 4.62, y1 = 5.5;
    add(TR, kit.extrude(halfRing(rr - 0.05, rr + 0.05), y1 - 0.07, y1));
    add(TR, kit.extrude(halfRing(rr - 0.03, rr + 0.03), y0 + 0.08, y0 + 0.13));
    const ang = k => -Math.PI / 2 + 0.03 + (Math.PI - 0.06) * k / np;
    for (let k = 0; k <= np; k++) { const [x, z] = at(rr, ang(k)); box(TR, 0.07, y1 - y0, 0.07, x, y0, z); }
    for (let k = 0; k < np; k++) {
      const [xa, za] = at(rr, ang(k) + 0.025), [xb, zb] = at(rr, ang(k + 1) - 0.025);
      beam(TR, [xa, y0 + 0.13, za], [xb, y1 - 0.07, zb], 0.03, 0.04);
      beam(TR, [xa, y1 - 0.07, za], [xb, y0 + 0.13, zb], 0.03, 0.04);
    }
  }

  // collision for the crescent range
  {
    const ring = [];
    for (let i = 0; i <= 24; i++) { const g = S(sA + (sB - sA) * i / 24); ring.push([g.x, g.z]); }
    for (let i = 0; i <= 30; i++) { const g = N(nA + (nB - nA) * i / 30); ring.push([g.x, g.z]); }
    kit.collidePoly(ring, 14);
  }

  // ---------------------------------------------------------------- materials and meshes
  const MAT = {
    brick: kit.material({ color: '#aa6753', kind: 0, top: '#a7634e', y0: 0, y1: 28, vertexColors: true }),
    trim: kit.material({ color: '#f6efe2', kind: 2, vertexColors: true }),
    glass: kit.material({ color: '#2a3b3d', kind: 4 }),
    roof: kit.material({ color: '#5f777a', kind: 5, rough: 0.48, metal: 0.4, vertexColors: true }),
  };
  const fin = M => {
    if (M.p.length) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(M.p, 3)); g.setAttribute('color', new T.Float32BufferAttribute(M.c, 3)); g.computeVertexNormals(); M.g.push(g); }
    return M.g;
  };
  const group = new T.Group();
  group.add(kit.merge(fin(BR), MAT.brick), kit.merge(fin(TR), MAT.trim), kit.merge(fin(GL), MAT.glass), kit.merge(fin(RF), MAT.roof));
  return { object: group };
}
