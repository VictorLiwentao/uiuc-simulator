// Electrical and Computer Engineering Building (ECEB, 2014, SmithGroupJJR), 306 N Wright St, north campus.
// From photos: three terracotta-clad masses on the OSM outline. A taller deep red-orange lab bar along the north
// (its east end a "tower" framed in terracotta around a full-height screen of horizontal terracotta louvers),
// a 5-storey orange office bar with ribbon windows and light grey bands in front of it (projecting glass bays),
// and a 3-storey low block (east and south) wrapped in a screen of horizontal terracotta louvers on grey frames.
// The main (east) entrance is a tall grey-framed glass portal (the small OSM ring). A three-storey steel "solar
// canopy" of angled louvers stands in front of / over the glazed south-west wing, and the low roof and the office
// roof carry raised, south-tilted photovoltaic arrays. The west (Wright St) side and the north face were not
// photographed and are inferred in the same language (terracotta baguettes on the west glazing).
// Everything is built in a local frame aligned to the building (rotated 0.75 deg), origin at the plan centre.

const C = [-88.0, -838.5], ROT = 0.0130;   // local (x east, z south) -> world: rotate by ROT about y, then translate

export const meta = {
  name: 'Electrical and Computer Engineering Building',
  osm: ['r8840902'],
  flyover: { r: 100, h: 40, y: 12, a0: 0.75, center: C },
};

export function build(kit) {
  const T = kit.THREE;
  const MAT = {
    terra: kit.material({ color: '#cc7442', kind: 1, rough: 0.78 }),   // orange terracotta rainscreen (office bar)
    red: kit.material({ color: '#b4532f', kind: 1, rough: 0.78 }),     // deeper red-orange terracotta (lab bar, louvers)
    glass: kit.material({ color: '#24364a', kind: 4 }),                // windows and PV modules
    grey: kit.material({ color: '#a2a7aa', kind: 5, rough: 0.5, metal: 0.5 }), // aluminium frames, canopy, roofs
  };
  const G = { terra: [], red: [], glass: [], grey: [] };
  const RAW = { terra: [], red: [], glass: [], grey: [] };
  const tri = (m, a, b, c) => RAW[m].push(...a, ...b, ...c);
  const quad = (m, a, b, c, d) => { tri(m, a, b, c); tri(m, a, c, d); };
  const toWorld = (x, z) => [C[0] + x * Math.cos(ROT) + z * Math.sin(ROT), C[1] - x * Math.sin(ROT) + z * Math.cos(ROT)];

  // ---------------------------------------------------------------- facade helpers (from grainger.js)
  // line(ax, az, nx, nz): u runs along the face, to the right as seen from outside; n is the outward normal
  const line = (ax, az, nx, nz) => u => ({ x: ax + nz * u, z: az - nx * u, dx: nz, dz: -nx, nx, nz });
  const S = (x0, z) => line(x0, z, 0, 1);      // south face, u from x0 eastward
  const E = (x, z1) => line(x, z1, 1, 0);      // east face, u from z1 northward
  const N = (x1, z) => line(x1, z, 0, -1);     // north face, u from x1 westward
  const W = (x, z0) => line(x, z0, -1, 0);     // west face, u from z0 southward
  const P = (f, y, d) => [f.x + f.nx * d, y, f.z + f.nz * d];

  function fbox(m, f, u0, u1, y0, y1, d0, d1) {
    const uc = (u0 + u1) / 2, dc = (d0 + d1) / 2;
    G[m].push(kit.box(u1 - u0, y1 - y0, d1 - d0, f.x + f.dx * uc + f.nx * dc, y0, f.z + f.dz * uc + f.nz * dc, Math.atan2(-f.dz, f.dx)));
  }
  // front + top + bottom faces of a thin horizontal band (no end caps)
  function band(m, path, u0, u1, y0, y1, d0, d1) {
    const fa = path(u0), fb = path(u1);
    quad(m, P(fa, y0, d1), P(fb, y0, d1), P(fb, y1, d1), P(fa, y1, d1));
    quad(m, P(fa, y1, d1), P(fb, y1, d1), P(fb, y1, d0), P(fa, y1, d0));
    quad(m, P(fa, y0, d0), P(fb, y0, d0), P(fb, y0, d1), P(fa, y0, d1));
  }
  // flat front quad (mullions, fins seen face-on)
  const flat = (m, path, u0, u1, y0, y1, d) => { const fa = path(u0), fb = path(u1); quad(m, P(fa, y0, d), P(fb, y0, d), P(fb, y1, d), P(fa, y1, d)); };

  // Wall surface with rectangular openings, reveals and recessed glass
  function gridWall(m, path, uA, uB, yA, yB, holes, { depth = 0.22 } = {}) {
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
      const dp = h.depth ?? depth, fa = path(h.u0), fb = path(h.u1), rm = h.rm ?? m;
      quad(rm, P(fa, h.y0, 0), P(fa, h.y0, -dp), P(fa, h.y1, -dp), P(fa, h.y1, 0));
      quad(rm, P(fb, h.y0, 0), P(fb, h.y1, 0), P(fb, h.y1, -dp), P(fb, h.y0, -dp));
      if (h.y0 > yA + 0.01) quad(rm, P(fa, h.y0, 0), P(fb, h.y0, 0), P(fb, h.y0, -dp), P(fa, h.y0, -dp));
      quad(rm, P(fa, h.y1, 0), P(fa, h.y1, -dp), P(fb, h.y1, -dp), P(fb, h.y1, 0));
      quad('glass', P(fa, h.y0, -dp), P(fb, h.y0, -dp), P(fb, h.y1, -dp), P(fa, h.y1, -dp));
      // mullions (front quads) and transoms
      const ms = h.ms ?? 1.5, n = Math.max(0, Math.round((h.u1 - h.u0) / ms) - 1), step = (h.u1 - h.u0) / (n + 1);
      for (let k = 1; k <= n; k++) { const u = h.u0 + k * step; flat('grey', path, u - 0.045, u + 0.045, h.y0, h.y1, -dp + 0.05); }
      for (const ty of h.tr || []) flat('grey', path, h.u0, h.u1, ty - 0.05, ty + 0.05, -dp + 0.05);
      if (h.band) { band('grey', path, h.u0 - 0.15, h.u1 + 0.15, h.y1, h.y1 + 0.14, -0.02, 0.07); band('grey', path, h.u0 - 0.15, h.u1 + 0.15, h.y0 - 0.14, h.y0, -0.02, 0.07); }
    }
  }
  // ribbon windows, one per floor
  const ribbons = (u0, u1, floors, o = {}) => floors.map(([y0, y1]) => ({ u0, u1, y0, y1, band: true, ...o }));

  // horizontal louver screen standing off a face: tilted terracotta blades on grey vertical frames
  function louvers(m, path, u0, u1, y0, y1, d, { pitch = 0.3, post = 3.0, tilt = 0.42, bw = 0.3, frame = true } = {}) {
    const f = path(0), ang = Math.atan2(-f.dz, f.dx), L = u1 - u0;
    for (let y = y0 + pitch / 2; y < y1; y += pitch) {
      const c = path((u0 + u1) / 2), g = new T.BoxGeometry(L, 0.045, bw);
      g.rotateX(tilt); g.rotateY(ang); g.translate(c.x + c.nx * d, y, c.z + c.nz * d); G[m].push(g);
    }
    if (!frame) return;
    const n = Math.max(1, Math.round(L / post));
    for (let k = 0; k <= n; k++) { const u = u0 + L * k / n; fbox('grey', f, u - 0.035, u + 0.035, y0, y1 + 0.1, d - bw / 2 - 0.05, d + bw / 2 - 0.05); }
    fbox('grey', f, u0 - 0.05, u1 + 0.05, y1, y1 + 0.16, 0.0, d + bw / 2 + 0.05);
  }
  // vertical terracotta baguettes in front of glazing
  function baguettes(m, path, u0, u1, y0, y1, d, sp = 0.46) {
    const f = path(0);
    for (let u = u0 + sp / 2; u < u1; u += sp) fbox(m, f, u - 0.07, u + 0.07, y0, y1, d, d + 0.3);
  }
  // tilted box: rotate X then Z then Y, centred at (x, y, z)
  function tbox(m, w, h, d, x, y, z, rx = 0, rz = 0, ry = 0) {
    const g = new T.BoxGeometry(w, h, d); if (rx) g.rotateX(rx); if (rz) g.rotateZ(rz); if (ry) g.rotateY(ry);
    G[m].push(g.translate(x, y, z));
  }
  const roofCap = (ring, y) => {
    G.grey.push(kit.extrude(kit.offset(ring, -0.05), y - 0.75, y - 0.6));                // membrane, below the parapet
    G.grey.push(kit.extrude(kit.offset(ring, 0.06), y, y + 0.12, [kit.offset(ring, -0.38)])); // metal coping
  };

  // ---------------------------------------------------------------- plan (local metres)
  const LW = -42.25, LE = 41.5, LN = -33.05, LS = -20.05;            // north lab bar
  const OW = -37.85, OE = 37.15, OS = -5.2, SLE = 35.75, SLW = -36.4; // office bar and its two glass slots
  const XE = 37.28, XS = 33.15, CX = -9.03, CZ = 18.35, SW = -37.95;  // low block, courtyard corner, south-west
  const PX0 = 34.17, PX1 = 38.77, PZ0 = -5.25, PZ1 = 9.8;            // east entrance portal (small OSM ring)
  const HB = 27.6, HO = 22.6, HL = 14.4, HP = 10.0;
  const FO = [0, 4.6, 9.2, 13.8, 18.4];                              // office floor levels
  const FL = [0, 4.6, 9.2];                                          // low block floor levels
  const offRib = f => [FO[f] + 1.0, FO[f] + 2.85];
  const lowRib = f => [FL[f] + 1.0, FL[f] + 3.6];

  // ---------------------------------------------------------------- lab bar (deep red-orange)
  {
    // north face: inferred lab ribbons, plain mechanical top
    const p = N(LE, LN), L = LE - LW;
    gridWall('red', p, 0, L, 0, HB, ribbons(1.6, L - 1.6, [[0.5, 3.9], ...[1, 2, 3, 4].map(offRib)], { ms: 3.0 }));
    // south face: exposed beside the office slots, and above the office roof
    gridWall('red', S(LW, LS), 0, SLW - LW, 0, HB, []);
    gridWall('red', S(SLE, LS), 0, LE - SLE, 0, HB, []);
    gridWall('red', S(SLW, LS), 0, SLE - SLW, HO, HB, []);
    // east "tower": terracotta frame around a full-height louvered screen; storefront at the base
    const D = LS - LN, pe = E(LE, LS);
    gridWall('red', pe, 0, D, 0, HB, [
      { u0: 1.5, u1: D - 1.5, y0: 0, y1: 4.0, depth: 0.35, ms: 1.7, rm: 'grey' },
      { u0: 1.5, u1: D - 1.5, y0: 4.6, y1: HB - 1.5, depth: 0.7, ms: 1.7, tr: [9.2, 13.8, 18.4, 23.0], rm: 'red' },
    ]);
    louvers('red', pe, 1.55, D - 1.55, 4.65, HB - 1.55, -0.32, { pitch: 0.33, post: 2.5, frame: false });
    for (const y of [9.2, 13.8, 18.4, 23.0]) fbox('grey', pe(0), 1.5, D - 1.5, y - 0.06, y + 0.06, -0.7, -0.08);
    for (const u of [D / 3, 2 * D / 3]) fbox('grey', pe(0), u - 0.05, u + 0.05, 4.6, HB - 1.5, -0.7, -0.1);
    // west end (Wright St, inferred): same frame, glazing behind vertical terracotta baguettes
    const pw = W(LW, LN);
    gridWall('red', pw, 0, D, 0, HB, [
      { u0: 1.5, u1: D - 1.5, y0: 0, y1: 4.0, depth: 0.35, ms: 1.7, rm: 'grey' },
      { u0: 1.5, u1: D - 1.5, y0: 4.6, y1: HB - 1.5, depth: 0.6, ms: 1.7, tr: [9.2, 13.8, 18.4, 23.0], rm: 'red' },
    ]);
    baguettes('red', pw, 1.5, D - 1.5, 4.6, HB - 1.5, -0.45);
    roofCap([[LW, LN], [LE, LN], [LE, LS], [LW, LS]], HB);
  }

  // ---------------------------------------------------------------- office bar (orange, ribbon windows)
  {
    // south face: full height on the courtyard, upper two floors above the low block
    const ps = S(OW, OS);
    gridWall('terra', ps, 0, CX - OW, 0, HO, ribbons(1.2, CX - OW - 0.6, [[0.4, 3.9], ...[1, 2, 3, 4].map(offRib)]));
    const ps2 = S(CX, OS), L2 = OE - CX;
    gridWall('terra', ps2, 0, L2, HL, HO, [
      ...ribbons(0.8, 32.5, [offRib(3), offRib(4)]),
      ...ribbons(32.5 + 1.6, L2 - 1.0, [offRib(4)]),
    ]);
    // projecting glass bay near the east end, just above the low roof
    { const f = ps2(0), u0 = 33.5, u1 = L2 - 0.6, y0 = HL + 0.4, y1 = HL + 3.6;
      fbox('grey', f, u0, u1, y0 - 0.25, y0, 0, 1.3); fbox('grey', f, u0, u1, y1, y1 + 0.3, 0, 1.3);
      fbox('grey', f, u0, u0 + 0.2, y0, y1, 0, 1.3); fbox('grey', f, u1 - 0.2, u1, y0, y1, 0, 1.3);
      flat('glass', ps2, u0 + 0.2, u1 - 0.2, y0, y1, 1.15);
      for (let u = u0 + 1.2; u < u1 - 0.5; u += 1.2) flat('grey', ps2, u - 0.04, u + 0.04, y0, y1, 1.2); }
    // east end (5-storey block beside the portal): ribbons, top-floor glass bay
    const D = OS - (-18.1), pe = E(OE, OS);
    gridWall('terra', pe, 0, D, 0, HO, [
      { u0: 0.2, u1: D - 1.0, y0: 0.4, y1: 3.9, depth: 0.3, band: true },
      ...ribbons(1.0, D - 1.0, [1, 2, 3].map(offRib)),
    ]);
    { const f = pe(0), u0 = 1.6, u1 = D - 1.6, y0 = FO[4] + 0.5, y1 = HO - 0.9;
      fbox('grey', f, u0, u1, y0 - 0.3, y0, 0, 1.4); fbox('grey', f, u0, u1, y1, y1 + 0.35, 0, 1.4);
      fbox('grey', f, u0, u0 + 0.22, y0, y1, 0, 1.4); fbox('grey', f, u1 - 0.22, u1, y0, y1, 0, 1.4);
      flat('glass', pe, u0 + 0.2, u1 - 0.2, y0, y1, 1.25);
      for (let u = u0 + 1.3; u < u1 - 0.5; u += 1.3) flat('grey', pe, u - 0.04, u + 0.04, y0, y1, 1.3); }
    // west end (Wright St): glazing behind terracotta baguettes, per the "east/west baguettes" description
    const pw = W(OW, -18.1), Dw = OS - (-18.1);
    gridWall('terra', pw, 0, Dw, 0, HO, [{ u0: 0.9, u1: Dw - 0.9, y0: 0.3, y1: HO - 0.8, depth: 0.5, ms: 1.6, tr: FO.slice(1), rm: 'terra' }]);
    baguettes('terra', pw, 0.9, Dw - 0.9, 4.6, HO - 0.8, -0.4);
    // glass slots between the office bar and the lab bar (OSM notches), with their side returns
    for (const [path, len] of [[E(SLE, -18.1), 1.95], [W(SLW, LS), 1.95]])
      gridWall('grey', path, 0, len, 0, HO, [{ u0: 0.08, u1: len - 0.08, y0: 0.1, y1: HO - 0.3, depth: 0.08, ms: 9, tr: FO.slice(1) }]);
    gridWall('terra', N(OE, -18.1), 0, OE - SLE, 0, HO, []);
    gridWall('terra', N(SLW, -18.1), 0, SLW - OW, 0, HO, []);
    roofCap([[SLW, LS], [SLE, LS], [SLE, -18.1], [OE, -18.1], [OE, OS], [OW, OS], [OW, -18.1], [SLW, -18.1]], HO);
  }

  // ---------------------------------------------------------------- low block (3 storeys, louver screen)
  {
    const lowFloors = [lowRib(1), lowRib(2)];
    // east face (lawn side), south of the portal
    const D = XS - PZ1, pe = E(XE, XS);
    gridWall('terra', pe, 0, D, 0, HL, [
      { u0: 0.5, u1: D - 0.3, y0: 0.3, y1: 4.0, depth: 0.35, ms: 1.6, rm: 'grey' },
      ...ribbons(0.5, D - 0.3, lowFloors, { depth: 0.3, band: false }),
    ]);
    louvers('red', pe, 0, D, 4.5, HL + 0.5, 0.9);
    // above the portal (wall set back in the notch; screen continues in front)
    gridWall('terra', E(PX0, PZ1), 0, PZ1 - OS, HP, HL, ribbons(0.3, PZ1 - OS - 0.3, [[HP + 0.5, HL - 1.0]], { band: false }));
    louvers('red', E(PX0, PZ1), 0, PZ1 - OS, HP + 0.15, HL + 0.5, XE - PX0 + 0.9, { post: 2.5 });
    // south face: glazed curtain wall under the solar canopy (west), louvered terracotta (east)
    const CW = 1.5 - SW;
    gridWall('terra', S(SW, XS), 0, CW, 0, HL, [0, 1, 2].map(f => ({ u0: 0.6, u1: CW - 0.3, y0: FL[f] + 0.3, y1: FL[f] + 4.0, depth: 0.25, ms: 1.5, tr: [FL[f] + 2.6], rm: 'grey' })));
    const ps = S(1.5, XS), L = XE - 1.5;
    gridWall('terra', ps, 0, L, 0, HL, [
      { u0: 5.2, u1: L - 0.5, y0: 0.3, y1: 4.0, depth: 0.35, ms: 1.6, rm: 'grey' },
      ...ribbons(0.3, L - 0.5, lowFloors, { depth: 0.3, band: false }),
    ]);
    louvers('red', ps, 5.0, L, 4.5, HL + 0.5, 0.9);
    // tall vertical terracotta fins where the canopy meets the louvered block
    for (let u = 0.2; u < 4.9; u += 0.42) fbox('red', ps(0), u - 0.07, u + 0.07, 0, 16.2, 0.05, 0.75);
    fbox('grey', ps(0), 0, 5.0, 16.2, 16.4, 0.0, 0.85);
    // courtyard faces (inferred): ribbons, a glazed entrance on the courtyard's back wall
    const pc = W(CX, OS), Dc = CZ - OS;
    gridWall('terra', pc, 0, Dc, 0, HL, [
      { u0: 1.0, u1: 8.6, y0: 0.6, y1: 3.8, band: true }, { u0: 15.2, u1: Dc - 1.0, y0: 0.6, y1: 3.8, band: true },
      { u0: 8.6, u1: 15.2, y0: 0, y1: 8.2, depth: 0.6, ms: 1.32, tr: [3.2, 4.6], rm: 'grey' },
      ...ribbons(1.0, 8.6, [lowRib(1)]), ...ribbons(15.2, Dc - 1.0, [lowRib(1)]), ...ribbons(1.0, Dc - 1.0, [lowRib(2)]),
    ]);
    fbox('grey', pc(0), 8.2, 15.6, 8.2, 8.6, -0.1, 1.6);
    const pn = N(CX, CZ);
    gridWall('terra', pn, 0, CX - SW, 0, HL, ribbons(1.0, CX - SW - 1.0, [[0.6, 3.8], ...lowFloors]));
    // west end of the south wing (Wright St side) with a glazed entrance bay (the OSM bump)
    const pw = W(SW, CZ), Dw = XS - CZ;
    gridWall('terra', pw, 0, Dw, 0, HL, [
      { u0: 0.8, u1: 2.6, y0: 0.6, y1: 3.8, band: true }, { u0: 12.9, u1: Dw - 0.6, y0: 0.6, y1: 3.8, band: true },
      ...ribbons(0.8, Dw - 0.6, [lowRib(2)]),
      { u0: 2.95, u1: 12.75, y0: 0, y1: 8.9, depth: 0.1, ms: 9, rm: 'grey' },
    ]);
    { const pb = W(-39.2, 21.3), Db = 9.8, f = pb(0);
      gridWall('grey', pb, 0, Db, 0, 9.0, [{ u0: 0.6, u1: Db - 0.6, y0: 0, y1: 8.2, depth: 0.25, ms: 1.4, tr: [3.1, 5.6] }]);
      fbox('grey', f, -0.05, Db + 0.05, 9.0, 9.2, -1.3, 0.05);
      gridWall('grey', N(SW, 21.3), 0, 1.25, 0, 9.0, []); gridWall('grey', S(-39.2, 31.1), 0, 1.25, 0, 9.0, []);
      G.grey.push(kit.extrude([[-39.2, 21.3], [SW, 21.3], [SW, 31.1], [-39.2, 31.1]], 9.0, 9.05)); }
    roofCap([[CX, OS], [PX0, OS], [PX0, PZ1], [XE, PZ1], [XE, XS], [SW, XS], [SW, CZ], [CX, CZ]], HL);
  }

  // ---------------------------------------------------------------- east entrance portal (grey frame, glass)
  {
    const D = PZ1 - PZ0, pf = E(PX1, PZ1);
    gridWall('grey', pf, 0, D, 0, HP, [{ u0: 0.9, u1: D - 0.9, y0: 0, y1: HP - 1.1, depth: 0.45, ms: 1.33, tr: [3.3, 6.2] }]);
    for (let k = 1; k < 10; k++) { const u = 0.9 + (D - 1.8) * k / 10; fbox('grey', pf(0), u - 0.06, u + 0.06, 0, HP - 1.1, -0.45, -0.25); }
    gridWall('grey', S(PX0, PZ1), 0, PX1 - PX0, 0, HP, []);
    gridWall('grey', N(PX1, PZ0), 0, PX1 - PX0, 0, HP, []);
    G.grey.push(kit.extrude([[PX0, PZ0], [PX1, PZ0], [PX1, PZ1], [PX0, PZ1]], HP, HP + 0.12));
    // "Amplifiers" sculpture pair in front of the doors (two tall coloured columns), kept simple
    for (const dz of [-1.6, 1.6]) { const [x, z] = [PX1 + 2.4, (PZ0 + PZ1) / 2 + dz]; G.grey.push(kit.cyl(0.35, 0.45, 4.2, x, 0, z, 8)); const [wx, wz] = toWorld(x, z); kit.collideCircle(wx, wz, 0.5, 4.2); }
  }

  // ---------------------------------------------------------------- the south solar canopy (steel + angled louvers)
  {
    const x0 = -41.0, x1 = 1.5, zf = 37.0, zb = 16.6, yb = 16.2, yt = 16.7;
    const posts = [-40.5, -33.6, -26.7, -19.8, -12.9, -6.0, 1.0];
    for (const x of posts) {
      G.grey.push(kit.cyl(0.18, 0.2, yb, x, 0, zf, 8));
      const [wx, wz] = toWorld(x, zf); kit.collideCircle(wx, wz, 0.3, yt);
      tbox('grey', 0.22, 0.5, zf - zb + 0.4, x, (yb + yt) / 2, (zf + zb) / 2);               // cross girder
      if (x > SW + 0.3) for (const z of [zb, 23.3, 30.0]) tbox('grey', 0.16, yb - HL + 0.6, 0.16, x, (HL - 0.6 + yb) / 2, z); // roof stubs
    }
    for (const z of [zf, 30.0, 23.3, zb]) tbox('grey', x1 - x0, 0.42, 0.2, (x0 + x1) / 2, yt - 0.21, z); // long beams
    for (const y of [FL[1], FL[2], 13.8]) tbox('grey', x1 - x0, 0.2, 0.12, (x0 + x1) / 2, y, zf);      // front rails
    tbox('grey', x1 - x0 + 0.3, 0.75, 0.12, (x0 + x1) / 2, yt - 0.2, zf + 0.2);                  // front fascia
    for (let x = x0 + 0.3; x < x1; x += 0.56) tbox('grey', 0.42, 0.04, zf - zb + 0.6, x, yt + 0.12, (zf + zb) / 2, 0, 0.55); // louvers
  }

  // ---------------------------------------------------------------- rooftop photovoltaic arrays
  function pvRow(xa, xb, zc, yLow, depth = 3.4, tilt = 0.21, mw = 1.05) {
    const rise = depth * Math.sin(tilt), run = depth * Math.cos(tilt);
    const zs = zc + run / 2, zn = zc - run / 2, ys = yLow, yn = yLow + rise;
    tbox('grey', xb - xa, 0.08, depth, (xa + xb) / 2, (ys + yn) / 2 - 0.06, zc, tilt);       // rack frame
    const n = Math.max(1, Math.round((xb - xa) / mw)), w = (xb - xa) / n;
    for (let k = 0; k < n; k++) {
      const a = xa + k * w + 0.03, b = xa + (k + 1) * w - 0.03;
      for (const [t0, t1] of [[0.02, 0.49], [0.51, 0.98]]) {
        const za = zs - run * t0, zb2 = zs - run * t1, ya = ys + rise * t0, yb2 = ys + rise * t1;
        quad('glass', [a, ya, za], [b, ya, za], [b, yb2, zb2], [a, yb2, zb2]);
      }
    }
    for (let x = xa + 0.4; x < xb; x += 6.5) {
      tbox('grey', 0.1, ys - (yLow - 1.6) , 0.1, x, (ys + yLow - 1.6) / 2 - 0.05, zs - 0.2);
      tbox('grey', 0.1, yn - (yLow - 1.6), 0.1, x, (yn + yLow - 1.6) / 2 - 0.05, zn + 0.2);
    }
  }
  // low roof: raised south-tilted rows, clear of the canopy and the penthouse
  for (const zc of [-1.2, 3.5, 8.2, 12.9, 17.6, 22.3, 27.0, 31.0]) {
    const xa = zc > 14 ? 3.0 : -7.8;
    if (zc > -2 && zc < 10) { pvRow(xa, 5.0, zc, HL + 1.0); pvRow(15.0, 32.8, zc, HL + 1.0); }
    else pvRow(xa, 32.8, zc, HL + 1.0);
  }
  G.grey.push(kit.box(9.0, 4.6, 8.0, 10.0, HL - 0.6, 3.5));                                  // stair / mech penthouse
  // office roof and the lab roof edge
  for (const zc of [-15.6, -9.6]) pvRow(-35.5, 34.0, zc, HO + 0.7);
  for (const [a, b] of [[-41, -14], [13, 40.3]]) pvRow(a, b, -23.0, HB + 0.6);
  G.grey.push(kit.box(24.0, 4.8, 9.0, -0.5, HB - 0.6, -27.5));                               // lab mechanical penthouse
  G.grey.push(kit.box(10.0, 2.4, 6.0, -28.0, HB - 0.6, -28.5));

  // ---------------------------------------------------------------- assemble
  for (const m of Object.keys(RAW)) if (RAW[m].length) {
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(RAW[m], 3)); g.computeVertexNormals(); G[m].push(g);
  }
  const group = new T.Group();
  for (const m of Object.keys(G)) if (G[m].length) group.add(kit.merge(G[m], MAT[m]));
  group.rotation.y = ROT;
  group.position.set(C[0], 0, C[1]);
  return { object: group };
}
