// Illini Union (1941 Georgian / Colonial Revival, south addition 1963).
// Built on the real OSM outline (w137475374), which is a T: the original E-W range on Green Street (north) with
// end pavilions, a pedimented centre pavilion and the columned portico with its balcony; and the long stem running
// south to the Main Quad, a hipped 3-storey block with its own clock cupola above a one-storey arcaded front and
// terrace. The single-storey arcade wing on the SW encloses the Diana Fountain court.
// Everything is modelled in a local frame (u east, v south) rotated ~1 deg to the outline.

export const meta = {
  name: 'Illini Union',
  osm: ['w137475374'],
  flyover: { r: 92, h: 24, y: 13, a0: -0.6, center: [-2, -208] },
};

const TH = 0.018, OX = -2.0, OZ = -228.0;   // local frame: world = R_y(TH) * (u, y, v) + (OX, 0, OZ)
const EAVE = 13.25, RISE = 9.0, RUN = 8.9;   // cornice top, roof rise and horizontal run

export function build(kit) {
  const { THREE } = kit;
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const UP = V(0, 1, 0);
  const mk = () => ({ p: [], n: [], geos: [] });
  const B = mk(), T = mk(), R = mk(), G = mk();   // brick, white trim, slate roof, glass

  // ---------------------------------------------------------------- low-level geometry
  function tri(m, a, b, c, n) { m.p.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z); for (let k = 0; k < 3; k++) m.n.push(n.x, n.y, n.z); }
  // planar polygon, fanned from pts[0]; flipped to face `hint`
  function poly(m, pts, hint) {
    let nx = 0, ny = 0, nz = 0;
    for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; nx += (a.y - b.y) * (a.z + b.z); ny += (a.z - b.z) * (a.x + b.x); nz += (a.x - b.x) * (a.y + b.y); }
    const n = V(nx, ny, nz).normalize();
    if (hint && n.dot(hint) < 0) { pts = [pts[0], ...pts.slice(1).reverse()]; n.negate(); }
    for (let i = 1; i < pts.length - 1; i++) tri(m, pts[0], pts[i], pts[i + 1], n);
  }
  // axis-aligned box; faces: x X (−x/+x), y Y, z Z
  function abox(m, x0, x1, y0, y1, z0, z1, faces = 'xXyYzZ') {
    if (faces.includes('x')) poly(m, [V(x0, y0, z0), V(x0, y0, z1), V(x0, y1, z1), V(x0, y1, z0)], V(-1, 0, 0));
    if (faces.includes('X')) poly(m, [V(x1, y0, z0), V(x1, y0, z1), V(x1, y1, z1), V(x1, y1, z0)], V(1, 0, 0));
    if (faces.includes('y')) poly(m, [V(x0, y0, z0), V(x1, y0, z0), V(x1, y0, z1), V(x0, y0, z1)], V(0, -1, 0));
    if (faces.includes('Y')) poly(m, [V(x0, y1, z0), V(x1, y1, z0), V(x1, y1, z1), V(x0, y1, z1)], UP);
    if (faces.includes('z')) poly(m, [V(x0, y0, z0), V(x1, y0, z0), V(x1, y1, z0), V(x0, y1, z0)], V(0, 0, -1));
    if (faces.includes('Z')) poly(m, [V(x0, y0, z1), V(x1, y0, z1), V(x1, y1, z1), V(x0, y1, z1)], V(0, 0, 1));
  }

  // ---------------------------------------------------------------- facade frame
  // F = { axis: 'v' (wall plane v = at) | 'u' (plane u = at), at, out: ±1 (outward), s0, s1 (extent along the wall) }
  const fP = (F, s, y, d) => F.axis === 'v' ? V(s, y, F.at + F.out * d) : V(F.at + F.out * d, y, s);
  const fN = (F) => F.axis === 'v' ? V(0, 0, F.out) : V(F.out, 0, 0);
  const fS = (F) => F.axis === 'v' ? V(1, 0, 0) : V(0, 0, 1);
  // box in facade coords; faces: f front, k back, l (s=sA), r (s=sB), t top, b bottom
  function fbox(m, F, sA, sB, yA, yB, dA, dB, faces = 'flrtb') {
    const N = fN(F), S = fS(F);
    const q = (pts, h) => poly(m, pts, h);
    if (faces.includes('f')) q([fP(F, sA, yA, dB), fP(F, sB, yA, dB), fP(F, sB, yB, dB), fP(F, sA, yB, dB)], N);
    if (faces.includes('k')) q([fP(F, sA, yA, dA), fP(F, sB, yA, dA), fP(F, sB, yB, dA), fP(F, sA, yB, dA)], N.clone().negate());
    if (faces.includes('l')) q([fP(F, sA, yA, dA), fP(F, sA, yA, dB), fP(F, sA, yB, dB), fP(F, sA, yB, dA)], S.clone().negate());
    if (faces.includes('r')) q([fP(F, sB, yA, dA), fP(F, sB, yA, dB), fP(F, sB, yB, dB), fP(F, sB, yB, dA)], S);
    if (faces.includes('t')) q([fP(F, sA, yB, dA), fP(F, sB, yB, dA), fP(F, sB, yB, dB), fP(F, sA, yB, dB)], UP);
    if (faces.includes('b')) q([fP(F, sA, yA, dA), fP(F, sB, yA, dA), fP(F, sB, yA, dB), fP(F, sA, yA, dB)], V(0, -1, 0));
  }
  const frect = (m, F, sA, sB, yA, yB, d) => poly(m, [fP(F, sA, yA, d), fP(F, sB, yA, d), fP(F, sB, yB, d), fP(F, sA, yB, d)], fN(F));
  function fdisc(m, F, cs, cy, d, r, a0 = 0, a1 = Math.PI * 2, seg = 12) {
    const pts = [fP(F, cs, cy, d)];
    for (let i = 0; i <= seg; i++) { const a = a0 + (a1 - a0) * i / seg; pts.push(fP(F, cs + Math.cos(a) * r, cy + Math.sin(a) * r, d)); }
    if (a1 - a0 >= Math.PI * 2 - 1e-6) pts.pop();
    poly(m, pts, fN(F));
  }

  // one window / door opening in a wall of thickness t (reveals come from the piers and bands around it)
  function opening(F, w, sill, rowTop, t) {
    const a = w.c - w.w / 2, b = w.c + w.w / 2, r = w.w / 2, ws = w.ws ?? sill, hd = w.head;
    const top = hd + (w.arch ? r : 0);
    if (top < rowTop - 1e-3) fbox(B, F, a, b, top, rowTop, -t, 0, 'fb');
    if (ws > sill + 1e-3) fbox(B, F, a, b, sill, ws, -t, 0, 'ft');
    const dB = -t + 0.06, dG = -t + 0.12, m = 0.075;
    frect(T, F, a, b, ws, hd, dB);                                   // white frame / door leaf
    if (!w.door) {
      const mid = ws + (hd - ws) * 0.52;
      const nc = w.w > 2.2 ? 3 : 2, cw = (w.w - 2 * m - (nc - 1) * 0.05) / nc;   // sashes split by a glazing bar
      for (let k = 0; k < nc; k++) {
        const x0 = a + m + k * (cw + 0.05);
        frect(G, F, x0, x0 + cw, ws + m, mid - 0.035, dG);
        frect(G, F, x0, x0 + cw, mid + 0.035, hd - (w.arch ? 0.03 : m), dG);
      }
      fbox(T, F, a - 0.09, b + 0.09, ws - 0.1, ws + 0.02, -t + 0.02, 0.07, 'ftlr');   // stone sill
    }
    if (w.arch) {
      fdisc(T, F, w.c, hd, dB, r, 0, Math.PI, 8);
      fdisc(G, F, w.c, hd, dG, r - m, 0, Math.PI, 8);
      const arc = []; for (let i = 0; i <= 8; i++) { const an = Math.PI * i / 8; arc.push([w.c + Math.cos(an) * r, hd + Math.sin(an) * r, an]); }
      // brick spandrels either side of the arch, then the curved reveal
      poly(B, [fP(F, b, top, 0), ...arc.slice(0, 5).map(p => fP(F, p[0], p[1], 0))], fN(F));
      poly(B, [fP(F, a, top, 0), ...arc.slice(4).map(p => fP(F, p[0], p[1], 0))], fN(F));
      for (let i = 0; i < 8; i++) {
        const p = arc[i], q = arc[i + 1], am = (p[2] + q[2]) / 2;
        const hint = fS(F).multiplyScalar(-Math.cos(am)).add(V(0, -Math.sin(am), 0));
        poly(B, [fP(F, p[0], p[1], 0), fP(F, q[0], q[1], 0), fP(F, q[0], q[1], -t), fP(F, p[0], p[1], -t)], hint);
      }
      if (w.keyArch) fbox(T, F, w.c - 0.2, w.c + 0.2, top - 0.3, top + 0.28, 0, 0.05, 'flrtb');
    }
    if (w.key) fbox(T, F, w.c - 0.24, w.c + 0.24, top, top + w.key, 0, 0.035, 'flr');
  }

  // a wall with regular bays of openings. rows: [{sill, head, w, arch?, key?}], top: wall top
  function facade(F, rows, top, opt = {}) {
    const { s0, s1 } = F, L = s1 - s0, t = 0.42;
    const n = opt.n ?? (L < 2.5 ? 0 : Math.max(1, Math.round((L - 1.0) / 3.3)));
    const y0 = opt.y0 ?? 0;
    if (!n) { fbox(B, F, s0, s1, y0, top, -t, 0, 'f'); return; }
    const sp = L / n, cs = [];
    for (let i = 0; i < n; i++) cs.push(s0 + (i + 0.5) * sp);
    let y = y0;
    rows.forEach((row, ri) => {
      const all = cs.map((c, i) => ({ c, ...row, ...(opt.win ? opt.win(ri, i, n) : null) }));
      const rowTop = Math.max(...all.map(w => w.head + (w.arch ? w.w / 2 : 0)));
      const wins = all.filter(w => !w.none);
      if (row.sill > y + 1e-3) fbox(B, F, s0, s1, y, row.sill, -t, 0, 'ftb');
      let e = s0;
      for (const w of wins) {
        const a = w.c - w.w / 2;
        if (a > e + 1e-3) fbox(B, F, e, a, row.sill, rowTop, -t, 0, e === s0 ? 'fr' : 'flr');
        e = w.c + w.w / 2;
      }
      if (s1 > e + 1e-3) fbox(B, F, e, s1, row.sill, rowTop, -t, 0, 'fl');
      for (const w of wins) opening(F, w, row.sill, rowTop, t);
      y = rowTop;
    });
    fbox(B, F, s0, s1, y, top, -t, 0, 'fb');
  }

  // facade frames for each edge of an axis-aligned ring; outward side found by point-in-polygon
  function pip(x, z, r) { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [xi, zi] = r[i], [xj, zj] = r[j]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c; } return c; }
  function edges(r) {
    return r.map((p, i) => {
      const q = r[(i + 1) % r.length];
      const alongU = Math.abs(q[0] - p[0]) > Math.abs(q[1] - p[1]);
      const mx = (p[0] + q[0]) / 2, mz = (p[1] + q[1]) / 2;
      if (alongU) return { axis: 'v', at: mz, out: pip(mx, mz + 0.3, r) ? -1 : 1, s0: Math.min(p[0], q[0]), s1: Math.max(p[0], q[0]) };
      return { axis: 'u', at: mx, out: pip(mx + 0.3, mz, r) ? -1 : 1, s0: Math.min(p[1], q[1]), s1: Math.max(p[1], q[1]) };
    });
  }
  const band = (m, ring, y0, y1, off) => m.geos.push(kit.extrude(kit.offset(ring, off), y0, y1));

  // truncated hip roof over a rectangle (eave at y, deck at y + h)
  function hip(u0, u1, v0, v1, y, h, run) {
    const ru = Math.min(run, (u1 - u0) / 2 - 0.3), rv = Math.min(run, (v1 - v0) / 2 - 0.3);
    const a = [V(u0, y, v0), V(u1, y, v0), V(u1, y, v1), V(u0, y, v1)];
    const b = [V(u0 + ru, y + h, v0 + rv), V(u1 - ru, y + h, v0 + rv), V(u1 - ru, y + h, v1 - rv), V(u0 + ru, y + h, v1 - rv)];
    const hints = [V(0, 1, -1), V(1, 1, 0), V(0, 1, 1), V(-1, 1, 0)];
    for (let i = 0; i < 4; i++) poly(R, [a[i], a[(i + 1) % 4], b[(i + 1) % 4], b[i]], hints[i]);
    poly(R, b, UP);
  }

  // ================================================================ main 3-storey block (original range + stem)
  const NR = [
    [-43.2, -51.0], [-25.1, -51.0], [-25.1, -43.6], [-8.5, -43.6], [-8.5, -44.2], [9.7, -44.2], [9.7, -43.6],
    [25.7, -43.6], [25.7, -51.2], [43.7, -51.2], [43.7, -14.2], [26.4, -14.2], [26.5, 46.4], [-25.9, 46.4],
    [-25.9, -13.4], [-43.2, -13.4],
  ];
  const R3 = [
    { sill: 1.15, head: 3.95, w: 1.3, key: 0.7 },
    { sill: 5.65, head: 8.35, w: 1.3 },
    { sill: 9.45, head: 11.55, w: 1.22 },
  ];
  // quad (south) front: French windows under arches, two bay windows and a glazed door in the middle
  const QS = { sill: 0.35, head: 3.3, w: 1.7, arch: true, keyArch: true, key: 0 };
  edges(NR).forEach((F, i) => {
    if (i === 4) {   // pedimented centre pavilion behind the portico: three arched doors on the ground floor
      facade(F, [{ sill: 0.3, head: 3.95, w: 1.3, ws: 1.15, key: 0.55 }, R3[1], R3[2]], 13.0, {
        n: 5, win: (ri, k) => (ri === 0 && k >= 1 && k <= 3) ? { door: true, arch: true, w: 1.8, head: 3.2, ws: 0.3, key: 0 } : null,
      });
    } else if (i === 12) {
      facade(F, [QS, R3[1], R3[2]], 13.0, {
        n: 15, win: (ri, k) => ri ? null : (k === 5 || k === 6 || k === 8 || k === 9) ? { none: true } : k === 7 ? { door: true, w: 2.0, head: 3.25 } : null,
      });
    } else facade(F, R3, 13.0);
  });
  band(T, NR, 0, 0.9, 0.07);          // limestone water table
  band(T, NR, 4.65, 4.95, 0.07);      // belt course
  band(T, NR, 12.3, 12.6, 0.06);      // frieze
  band(T, NR, 12.6, 12.85, 0.22);     // bed mould
  band(T, NR, 12.85, EAVE, 0.45);     // modillion cornice

  // roofs: north range, the two end pavilions and the long stem (their union forms the valleys)
  hip(-43.65, 44.15, -44.05, -13.85, EAVE, RISE, RUN);
  hip(-43.65, -24.65, -51.45, -12.95, EAVE, RISE, RUN);
  hip(25.25, 44.15, -51.65, -13.75, EAVE, RISE, RUN);
  hip(-26.35, 26.95, -44.05, 46.85, EAVE, RISE + 0.05, RUN);
  const DECK = EAVE + RISE + 0.05;

  // ---------------------------------------------------------------- quad front: bay windows and balcony
  const FQ = { axis: 'v', at: 46.4, out: 1 };
  function bayWindow(F, c, hw, pr) {
    const hf = hw - pr * 0.8, ctr = [c, pr * 0.3];
    const pl = [[c - hw, 0], [c - hf, pr], [c + hf, pr], [c + hw, 0]];
    for (let k = 0; k < 3; k++) {
      const [s0, d0] = pl[k], [s1, d1] = pl[k + 1];
      const len = Math.hypot(s1 - s0, d1 - d0), ns = (d1 - d0) / len, nd = -(s1 - s0) / len;
      const sg = ((s0 + s1) / 2 - ctr[0]) * ns + ((d0 + d1) / 2 - ctr[1]) * nd > 0 ? 1 : -1;
      const hint = fS(F).multiplyScalar(ns * sg).add(fN(F).multiplyScalar(nd * sg));
      const Q = (y0, y1, m, off = 0, a = 0, b = 1) => poly(m, [
        fP(F, s0 + (s1 - s0) * a + ns * sg * off, y0, d0 + (d1 - d0) * a + nd * sg * off), fP(F, s0 + (s1 - s0) * b + ns * sg * off, y0, d0 + (d1 - d0) * b + nd * sg * off),
        fP(F, s0 + (s1 - s0) * b + ns * sg * off, y1, d0 + (d1 - d0) * b + nd * sg * off), fP(F, s0 + (s1 - s0) * a + ns * sg * off, y1, d0 + (d1 - d0) * a + nd * sg * off)], hint);
      Q(0, 0.8, T); Q(0.8, 3.75, G); Q(3.75, 4.3, T, 0.12);
      const np = Math.max(2, Math.round(len / 0.8));
      for (let j = 0; j <= np; j++) { const a = j / np, e = 0.05 / len; Q(0.8, 3.75, T, 0.03, Math.max(0, a - e), Math.min(1, a + e)); }
      Q(2.95, 3.03, T, 0.03);
      poly(T, [fP(F, s0, 3.75, d0), fP(F, s1, 3.75, d1), fP(F, s1 + ns * sg * 0.12, 3.75, d1 + nd * sg * 0.12), fP(F, s0 + ns * sg * 0.12, 3.75, d0 + nd * sg * 0.12)], V(0, -1, 0));
    }
    poly(R, pl.map(([s, d]) => fP(F, s, 4.3, d + 0.12)), UP);
    const [cx, cz] = toW(c, 46.4 + pr / 2); kit.collideBox(cx, cz, hw * 2, pr, -TH, 4.3);
  }
  const toW = (u, v) => [OX + u * Math.cos(TH) + v * Math.sin(TH), OZ - u * Math.sin(TH) + v * Math.cos(TH)];
  bayWindow(FQ, -5.0, 2.9, 1.2);
  bayWindow(FQ, 5.6, 2.9, 1.2);
  fbox(T, FQ, -3.4, 4.0, 5.3, 5.6, 0, 1.0, 'flrtb');                 // second-floor balcony
  for (const s of [-3.1, -1.0, 1.6, 3.7]) fbox(T, FQ, s - 0.12, s + 0.12, 4.75, 5.3, 0, 0.8, 'flrb');
  railing(T, [-3.35, 47.32], [3.95, 47.32], 5.6, 0.95);
  railing(T, [-3.35, 46.45], [-3.35, 47.32], 5.6, 0.95);
  railing(T, [3.95, 46.45], [3.95, 47.32], 5.6, 0.95);

  // ---------------------------------------------------------------- north pediment and portico
  {
    const pu0 = -8.95, pu1 = 10.15, pc = 0.6, ph = 4.4, fz = -44.75;
    const L = Math.hypot(pc - pu0, ph), ang = Math.atan2(ph, pc - pu0);
    poly(T, [V(-8.5, EAVE, -44.25), V(9.7, EAVE, -44.25), V(pc, EAVE + ph - 0.2, -44.25)], V(0, 0, -1));   // tympanum
    for (const sgn of [-1, 1]) {   // raking cornices
      const g = new THREE.BoxGeometry(L + 0.5, 0.42, 0.62).rotateZ(sgn * -ang);
      g.translate(pc + sgn * (pc - pu0) / 2, EAVE + ph / 2 + 0.05, -44.35);
      T.geos.push(g);
    }
    const ry = EAVE + ph + 0.22;
    poly(R, [V(pu0 - 0.15, EAVE + 0.1, fz + 0.2), V(pc, ry, fz + 0.2), V(pc, ry, -37), V(pu0 - 0.15, EAVE + 0.1, -37)], V(-1, 2.5, 0));
    poly(R, [V(pu1 + 0.15, EAVE + 0.1, fz + 0.2), V(pc, ry, fz + 0.2), V(pc, ry, -37), V(pu1 + 0.15, EAVE + 0.1, -37)], V(1, 2.5, 0));
    const Fp = { axis: 'v', at: -44.25, out: -1 };
    fdisc(G, Fp, pc, EAVE + 1.75, 0.06, 0.6, 0, Math.PI * 2, 12);    // oculus
    fdisc(T, Fp, pc, EAVE + 1.75, 0.03, 0.95, 0, Math.PI * 2, 12);

    // portico: paired Tuscan columns, entablature and the balcony railing above
    const cu = 0.63, pv0 = -48.75, pv1 = -44.2;
    abox(T, -6.95, 8.2, 0, 0.3, pv0, pv1, 'xXYz');
    const cols = [];
    for (const o of [7.0, 6.25, 2.55, 1.8]) { cols.push([cu - o, -48.2], [cu + o, -48.2]); }
    cols.push([cu - 7.0, -46.3], [cu + 7.0, -46.3], [cu - 7.0, -44.9], [cu + 7.0, -44.9]);
    for (const [x, z] of cols) {
      T.geos.push(kit.cyl(0.27, 0.31, 4.65, x, 0.3, z, 12, true));
      abox(T, x - 0.4, x + 0.4, 0.3, 0.55, z - 0.4, z + 0.4, 'xXYzZ');
      abox(T, x - 0.38, x + 0.38, 4.95, 5.15, z - 0.38, z + 0.38, 'xXyzZ');
    }
    abox(T, -6.95, 8.2, 5.15, 6.0, pv0, pv1, 'xXyYz');
    abox(T, -7.05, 8.3, 5.85, 6.05, pv0 - 0.1, pv1, 'xXyYz');
    railing(T, [-6.85, pv0 + 0.1], [8.1, pv0 + 0.1], 6.05, 1.0);
    railing(T, [-6.85, pv0 + 0.1], [-6.85, pv1], 6.05, 1.0);
    railing(T, [8.1, pv0 + 0.1], [8.1, pv1], 6.05, 1.0);
  }

  // Chippendale-style railing along an axis-aligned line: posts, rails and a cross in each bay
  function railing(m, p, q, y0, h) {
    const alongU = Math.abs(q[0] - p[0]) > Math.abs(q[1] - p[1]);
    const L = alongU ? Math.abs(q[0] - p[0]) : Math.abs(q[1] - p[1]);
    const nB = Math.max(1, Math.round(L / 1.3)), bw = L / nB;
    const at = (s) => alongU ? [Math.min(p[0], q[0]) + s, p[1]] : [p[0], Math.min(p[1], q[1]) + s];
    const rail = (yA, yB, th) => {
      const [x0, z0] = at(0), [x1, z1] = at(L);
      abox(m, Math.min(x0, x1) - (alongU ? 0 : th), Math.max(x0, x1) + (alongU ? 0 : th), yA, yB, Math.min(z0, z1) - (alongU ? th : 0), Math.max(z0, z1) + (alongU ? th : 0), alongU ? 'yYzZ' : 'xXyY');
    };
    rail(y0 + h - 0.1, y0 + h, 0.07); rail(y0 + 0.08, y0 + 0.16, 0.05);
    const dl = Math.hypot(bw, h - 0.26), da = Math.atan2(h - 0.26, bw);
    for (let i = 0; i <= nB; i++) {
      const [x, z] = at(i * bw);
      abox(m, x - 0.07, x + 0.07, y0, y0 + h + 0.04, z - 0.07, z + 0.07, 'xXYzZ');
      if (i === nB) continue;
      const [cx, cz] = at((i + 0.5) * bw);
      for (const sg of [-1, 1]) {
        const g = new THREE.BoxGeometry(dl, 0.04, 0.04).rotateZ(sg * da);
        if (!alongU) g.rotateY(Math.PI / 2);
        m.geos.push(g.translate(cx, y0 + 0.16 + (h - 0.26) / 2, cz));
      }
    }
  }
  // stone balustrade (terrace): plinth, balusters, top rail, posts; with a collider
  function balustrade(p, q) {
    const alongU = Math.abs(q[0] - p[0]) > Math.abs(q[1] - p[1]);
    const a = alongU ? Math.min(p[0], q[0]) : Math.min(p[1], q[1]), b = alongU ? Math.max(p[0], q[0]) : Math.max(p[1], q[1]);
    const F = alongU ? { axis: 'v', at: p[1], out: 1 } : { axis: 'u', at: p[0], out: 1 };
    fbox(T, F, a, b, 0, 0.28, -0.2, 0.2, 'fktlr');
    fbox(T, F, a, b, 0.86, 1.02, -0.18, 0.18, 'fktblr');
    const nP = Math.max(1, Math.round((b - a) / 2.6));
    for (let i = 0; i <= nP; i++) { const s = a + (b - a) * i / nP; fbox(T, F, s - 0.2, s + 0.2, 0, 1.1, -0.22, 0.22, 'fktlr'); }
    const nb = Math.round((b - a) / 0.38);
    for (let i = 0; i < nb; i++) { const s = a + (b - a) * (i + 0.5) / nb; fbox(T, F, s - 0.06, s + 0.06, 0.28, 0.86, -0.06, 0.06, 'fklr'); }
    const [cx, cz] = toW(alongU ? (a + b) / 2 : p[0], alongU ? p[1] : (a + b) / 2);
    kit.collideBox(cx, cz, alongU ? b - a : 0.45, alongU ? 0.45 : b - a, -TH, 1.1);
  }

  // ---------------------------------------------------------------- dormers (white fronts, arched sash, pedimented)
  function dormer(F, c) {
    fbox(R, F, c - 0.86, c + 0.86, 14.1, 16.5, -4.3, -0.95, 'lr');
    fbox(T, F, c - 0.9, c + 0.9, 14.1, 16.5, -1.02, -0.9, 'flr');
    frect(G, F, c - 0.45, c + 0.45, 14.75, 15.85, -0.88);
    fdisc(G, F, c, 15.85, -0.88, 0.45, 0, Math.PI, 6);
    fbox(T, F, c - 1.02, c + 1.02, 16.45, 16.62, -1.0, -0.82, 'fbt');
    poly(T, [fP(F, c - 1.05, 16.62, -0.84), fP(F, c + 1.05, 16.62, -0.84), fP(F, c, 17.36, -0.84)], fN(F));
    const S = fS(F);
    poly(R, [fP(F, c - 1.15, 16.58, -0.8), fP(F, c, 17.45, -0.8), fP(F, c, 17.45, -4.3), fP(F, c - 1.15, 16.58, -4.3)], S.clone().negate().add(UP));
    poly(R, [fP(F, c + 1.15, 16.58, -0.8), fP(F, c, 17.45, -0.8), fP(F, c, 17.45, -4.3), fP(F, c + 1.15, 16.58, -4.3)], S.clone().add(UP));
  }
  const lin = (a, b, n) => Array.from({ length: n }, (_, i) => n === 1 ? (a + b) / 2 : a + (b - a) * i / (n - 1));
  const DF = (axis, at, out) => ({ axis, at, out });
  lin(-22.25, 22.85, 13).forEach(c => dormer(DF('v', 46.4, 1), c));        // stem, quad side
  lin(-6.0, 42.6, 13).forEach(c => dormer(DF('u', -25.9, -1), c));         // stem west
  lin(-6.0, 42.6, 13).forEach(c => dormer(DF('u', 26.45, 1), c));          // stem east
  [-21.5, -17.0, -12.5, 13.7, 18.2, 22.7].forEach(c => dormer(DF('v', -43.6, -1), c));   // Green St centre range
  lin(-47.8, -16.6, 8).forEach(c => dormer(DF('u', -43.2, -1), c));        // west pavilion
  lin(-47.8, -16.6, 8).forEach(c => dormer(DF('u', 43.7, 1), c));          // east pavilion
  for (const o of [-4.6, 0, 4.6]) {
    dormer(DF('v', -51.0, -1), -34.15 + o); dormer(DF('v', -13.4, 1), -34.15 + o);
    dormer(DF('v', -51.2, -1), 34.7 + o); dormer(DF('v', -14.2, 1), 34.7 + o);
  }

  // ---------------------------------------------------------------- chimneys
  for (const [x, z] of [[-34.15, -22.6], [-34.15, -41.9], [34.7, -22.6], [34.7, -41.9], [-14.0, 40.6], [14.6, 40.6], [-13.5, -34.0], [14.7, -34.0]]) {
    abox(B, x - 1.05, x + 1.05, 18.0, 26.2, z - 0.55, z + 0.55, 'xXzZ');
    abox(T, x - 1.2, x + 1.2, 25.0, 25.25, z - 0.7, z + 0.7, 'xXyYzZ');
    abox(T, x - 1.22, x + 1.22, 26.2, 26.55, z - 0.72, z + 0.72, 'xXyYzZ');
    abox(R, x - 0.8, x + 0.8, 26.55, 26.65, z - 0.3, z + 0.3, 'Y');
  }

  // ---------------------------------------------------------------- clock cupolas (one on each range)
  const dome = new THREE.LatheGeometry([
    [1.66, 0], [1.62, 0.3], [1.45, 0.85], [1.08, 1.35], [0.62, 1.7], [0.28, 1.95], [0.14, 2.3], [0.0, 2.42],
  ].map(([x, y]) => new THREE.Vector2(x * 1.18, y * 1.1)), 12);
  function cupola(u, v, yd, arched) {
    const h1 = 2.08, h2 = 1.68;
    abox(T, u - h1, u + h1, yd - 2.5, yd + 3.7, v - h1, v + h1, 'xXzZ');
    const sides = [DF('v', v - h1, -1), DF('v', v + h1, 1), DF('u', u - h1, -1), DF('u', u + h1, 1)];
    for (const F of sides) {
      const c = F.axis === 'v' ? u : v;
      fdisc(G, F, c, yd + 1.95, 0.03, 0.9, 0, Math.PI * 2, 14);   // clock face
      fbox(T, F, c - h1 - 0.02, c - h1 + 0.36, yd - 2.5, yd + 3.7, 0, 0.09, 'flr');   // corner boards
      fbox(T, F, c + h1 - 0.36, c + h1 + 0.02, yd - 2.5, yd + 3.7, 0, 0.09, 'flr');
    }
    abox(T, u - h1 - 0.3, u + h1 + 0.3, yd + 3.7, yd + 4.1, v - h1 - 0.3, v + h1 + 0.3);
    abox(T, u - h2, u + h2, yd + 4.1, yd + 7.4, v - h2, v + h2, 'xXzZ');
    const bel = [DF('v', v - h2, -1), DF('v', v + h2, 1), DF('u', u - h2, -1), DF('u', u + h2, 1)];
    for (const F of bel) {
      const c = F.axis === 'v' ? u : v;
      if (arched) { frect(G, F, c - 0.6, c + 0.6, yd + 4.55, yd + 6.2, 0.03); fdisc(G, F, c, yd + 6.2, 0.03, 0.6, 0, Math.PI, 8); }
      else { frect(G, F, c - 0.62, c + 0.62, yd + 4.6, yd + 5.75, 0.03); frect(G, F, c - 0.62, c + 0.62, yd + 5.85, yd + 6.75, 0.03); }
      fbox(T, F, c - h2 - 0.1, c - h2 + 0.3, yd + 4.1, yd + 7.4, 0, 0.11, 'flr');   // corner pilasters
      fbox(T, F, c + h2 - 0.3, c + h2 + 0.1, yd + 4.1, yd + 7.4, 0, 0.11, 'flr');
    }
    abox(T, u - h2 - 0.4, u + h2 + 0.4, yd + 7.4, yd + 7.8, v - h2 - 0.4, v + h2 + 0.4);
    R.geos.push(dome.clone().translate(u, yd + 7.8, v));
    R.geos.push(new THREE.SphereGeometry(0.22, 8, 5).translate(u, yd + 10.55, v));
    R.geos.push(kit.cyl(0.05, 0.05, 1.95, u, yd + 10.5, v, 6, true));
    R.geos.push(new THREE.BoxGeometry(2.3, 0.08, 0.06).translate(u, yd + 12.4, v));          // weather vane arrow
    R.geos.push(new THREE.BoxGeometry(0.45, 0.32, 0.04).translate(u + 1.2, yd + 12.4, v));   // arrowhead
    R.geos.push(new THREE.BoxGeometry(0.55, 0.5, 0.04).translate(u - 1.1, yd + 12.45, v));   // tail
  }
  cupola(0.63, -33.2, DECK, true);
  cupola(0.3, 35.8, DECK, false);

  // ================================================================ SW arcade wing (one storey, Diana Fountain court)
  const SW = [[-43.3, 16.5], [-25.9, 16.5], [-25.9, 46.4], [-25.9, 53.7], [-43.3, 53.7]];
  const R1 = [{ sill: 0.85, head: 3.65, w: 1.9, arch: true, keyArch: true }];
  edges(SW).forEach((F, i) => {
    if (i === 1) return;                       // against the stem
    if (i === 0) facade(F, R1, 6.3, { n: 5, win: (ri, k) => k === 2 ? { door: true, ws: 0, w: 2.0, head: 3.4 } : null });
    else facade(F, R1, 6.3);
  });
  band(T, SW, 0, 0.75, 0.06);
  band(T, SW, 5.15, 5.4, 0.07);
  T.geos.push(kit.extrude(kit.offset(SW, 0.1), 6.3, 6.5, [kit.offset(SW, -0.32)]));   // parapet coping (ring)
  R.geos.push(kit.extrude(kit.offset(SW, -0.3), 5.9, 6.25));

  // ================================================================ west entrance vestibule (Diana Fountain side)
  const VE = [[-48.2, -36.2], [-43.2, -36.2], [-43.2, -28.6], [-48.2, -28.6]];
  edges(VE).forEach((F, i) => {
    if (i === 1) return;
    facade(F, [{ sill: 0.9, head: 3.5, w: 1.3 }], 5.4, i === 3 ? { n: 3, win: (ri, k) => k === 1 ? { door: true, arch: true, ws: 0, w: 1.8, head: 3.0 } : null } : { n: 1 });
  });
  band(T, VE, 0, 0.8, 0.06);
  band(T, VE, 5.0, 5.6, 0.18);
  R.geos.push(kit.extrude(kit.offset(VE, -0.1), 5.6, 5.7));

  // ================================================================ terrace balustrade in front of the quad facade
  for (const [a, b] of [[-25.9, -19.3], [-16.5, 16.7], [19.5, 26.4]]) balustrade([a, 53.4], [b, 53.4]);
  balustrade([26.4, 46.6], [26.4, 53.2]);

  // ---------------------------------------------------------------- assemble
  const P = kit.PALETTE;
  const mats = {
    B: kit.material({ color: '#8b4934', top: '#95523b', y0: 0, y1: 14, kind: 0 }),
    T: kit.material({ color: '#ebe5d8', kind: 2, rough: 0.7 }),
    R: kit.material({ color: '#453e3a', kind: 6, rough: 0.7 }),
    G: kit.material({ color: P.glass, kind: 4 }),
  };
  const group = new THREE.Group();
  for (const [k, m] of Object.entries({ B, T, R, G })) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(m.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(m.n, 3));
    const mesh = kit.merge([g, ...m.geos], mats[k], { shadow: k !== 'G' });
    group.add(mesh);
  }
  group.position.set(OX, 0, OZ);
  group.rotation.y = TH;
  group.updateMatrixWorld(true);
  return { object: group };
}
