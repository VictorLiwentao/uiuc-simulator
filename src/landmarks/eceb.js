// Electrical and Computer Engineering Building (ECEB, 2014, SmithGroupJJR), 306 N Wright St, north campus.
// From photos: three terracotta-clad masses on the OSM outline. A taller deep red-orange lab bar along the north
// (its east end a "tower" framed in terracotta around a full-height screen of horizontal terracotta louvers),
// a 5-storey orange office bar with ribbon windows and light grey bands in front of it (projecting glass bays),
// and a 3-storey low block (east and south) wrapped in a screen of horizontal terracotta louvers on grey frames.
// The main (east) entrance is a tall grey-framed glass portal (the small OSM ring). A three-storey steel "solar
// canopy" of angled louvers stands in front of / over the glazed south-west wing, and the low roof and the office
// roof carry raised, south-tilted photovoltaic arrays. The north face is inferred in the same language.
// Entrances (each one a door of the interior in src/interiors/eceb.js, placed from the facility access plans): the
// east portal is walk-in (open door pairs at both ends, two glass vestibules, the building's name in white on the
// glass beside the doors, the two sculptures with coloured glass ovals in front: Street View, Nov 2021, and a Grainger
// Engineering photo from inside); the south-west doors under a white flat canopy (Street View, Wright St, May 2026);
// the north-west door at the foot of the glass slot between the lab and office bars (same); the north door (plans
// only, not photographed).
// Everything is built in a local frame aligned to the building (rotated 0.75 deg), origin at the plan centre.

import { GROUND } from '../layers.js';
import { fogify } from '../env.js';

const C = [-88.0, -838.5], ROT = 0.0130;   // local (x east, z south) -> world: rotate by ROT about y, then translate

export const meta = {
  name: 'Electrical and Computer Engineering Building',
  osm: ['r8840902'],
  flyover: { r: 100, h: 40, y: 12, a0: 0.75, center: C },
};

export function build(kit) {
  const T = kit.THREE;
  const MAT = {
    terra: kit.material({ color: '#cc7442', kind: 3, rough: 0.78 }),   // orange terracotta rainscreen (office bar): long planks, 16 cm a course
    red: kit.material({ color: '#b4532f', kind: 3, rough: 0.78 }),     // deeper red-orange terracotta (lab bar, louvers)
    glass: kit.material({ color: '#24364a', kind: 4 }),                // windows and PV modules
    grey: kit.material({ color: '#a2a7aa', kind: 5, rough: 0.5, metal: 0.5 }), // aluminium frames, canopy, roofs
    stone: kit.material({ color: '#c6c6c0', kind: 1, rough: 0.85 }),  // pale concrete: entrance floors, canopy, landing
    art: kit.material({ color: '#ffffff', kind: 5, rough: 0.3, metal: 0.55, vertexColors: true }), // the sculptures
  };
  const G = { terra: [], red: [], glass: [], grey: [], stone: [] };
  const RAW = { terra: [], red: [], glass: [], grey: [], stone: [] };
  const LQ = [], ART = [];   // lettering quads on the portal glass; sculpture pieces [geometry, colour]
  const tri = (m, a, b, c) => RAW[m].push(...a, ...b, ...c);
  const quad = (m, a, b, c, d) => { tri(m, a, b, c); tri(m, a, c, d); };
  const toWorld = (x, z) => [C[0] + x * Math.cos(ROT) + z * Math.sin(ROT), C[1] - x * Math.sin(ROT) + z * Math.cos(ROT)];
  // collision box from local corners
  const cbox = (x0, z0, x1, z1, h) => { const [wx, wz] = toWorld((x0 + x1) / 2, (z0 + z1) / 2); kit.collideBox(wx, wz, x1 - x0, z1 - z0, -ROT, h); };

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
      if (h.glass === false) continue;   // the caller draws its own glazing (door openings)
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
    for (let k = 0; k <= n; k++) { const u = u0 + L * k / n; fbox('grey', f, u - 0.035, u + 0.035, y0, y1 + 0.1, d - bw / 2 - 0.12, d - bw / 2 + 0.01); }   // (behind the blades, not through them)
    fbox('grey', f, u0 - 0.05, u1 + 0.05, y1, y1 + 0.16, 0.0, d + bw / 2 + 0.05);
  }
  // tilted box: rotate X then Z then Y, centred at (x, y, z)
  function tbox(m, w, h, d, x, y, z, rx = 0, rz = 0, ry = 0) {
    const g = new T.BoxGeometry(w, h, d); if (rx) g.rotateX(rx); if (rz) g.rotateZ(rz); if (ry) g.rotateY(ry);
    G[m].push(g.translate(x, y, z));
  }
  const roofCap = (ring, y) => {
    G.grey.push(kit.extrude(kit.offset(ring, -0.05), y - 0.75, y - 0.6));                // membrane, below the parapet
    G.grey.push(kit.extrude(kit.offset(ring, 0.06), y, y + 0.12, [kit.offset(ring, -0.38)])); // metal coping
    G.grey.push(kit.extrude(kit.offset(ring, -0.1), y - 0.62, y, [kit.offset(ring, -0.35)]));   // the parapet's back, seen from the roof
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
    // the north door (plans: automatic door into the lab bar's north vestibule at x 20.65): a glass pair under a
    // small flat canopy, the ground-floor ribbon split around it
    const ND0 = LE - 21.55, ND1 = LE - 19.75;
    gridWall('red', p, 0, L, 0, HB, [
      ...ribbons(1.6, ND0 - 0.45, [[0.5, 3.9]], { ms: 3.0 }), ...ribbons(ND1 + 0.45, L - 1.6, [[0.5, 3.9]], { ms: 3.0 }),
      ...ribbons(1.6, L - 1.6, [1, 2, 3, 4].map(offRib), { ms: 3.0 }),
      { u0: ND0, u1: ND1, y0: 0, y1: 3.1, depth: 0.3, ms: 0.9, tr: [2.45], rm: 'grey' },
    ]);
    fbox('grey', p(0), ND0 - 0.5, ND1 + 0.5, 3.1, 3.32, -0.05, 1.5);
    for (const u of [ND0 + 0.75, ND1 - 0.75]) flat('grey', p, u - 0.02, u + 0.02, 0.9, 1.5, -0.24);   // pull handles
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
    // west end (Wright St, Street View 2026): same frame, glazing behind horizontal terracotta louvers like the east
    const pw = W(LW, LN);
    gridWall('red', pw, 0, D, 0, HB, [
      { u0: 1.5, u1: D - 1.5, y0: 0, y1: 4.0, depth: 0.35, ms: 1.7, rm: 'grey' },
      { u0: 1.5, u1: D - 1.5, y0: 4.6, y1: HB - 1.5, depth: 0.6, ms: 1.7, tr: [9.2, 13.8, 18.4, 23.0], rm: 'red' },
    ]);
    louvers('red', pw, 1.55, D - 1.55, 4.65, HB - 1.55, -0.32, { pitch: 0.33, post: 2.5, frame: false });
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
    // west end (Wright St, Street View 2026): terracotta with ribbon windows on the upper two floors, over a grey stone
    // base on the ground floor
    const pw = W(OW, -18.1), Dw = OS - (-18.1);
    gridWall('terra', pw, 0, Dw, 3.9, HO, ribbons(4.2, Dw - 0.9, [offRib(3), offRib(4)]));
    gridWall('grey', pw, 0, Dw, 0, 3.9, []);
    band('grey', pw, 0, Dw, 3.75, 3.95, 0, 0.08);
    // glass slots between the office bar and the lab bar (OSM notches), with their side returns
    gridWall('grey', E(SLE, -18.1), 0, 1.95, 0, HO, [{ u0: 0.08, u1: 1.87, y0: 0.1, y1: HO - 0.3, depth: 0.08, ms: 9, tr: FO.slice(1) }]);
    // the west slot is the north-west entrance (Street View, Wright St): a glass door pair at the foot of the glass
    // strip, in a grey frame between the two grey stone bases
    { const pw = W(SLW, LS);
      gridWall('grey', pw, 0, 1.95, 0, HO, [
        { u0: 0.08, u1: 1.87, y0: 3.0, y1: HO - 0.3, depth: 0.08, ms: 9, tr: FO.slice(2) },
        { u0: 0.12, u1: 1.83, y0: 0, y1: 2.75, depth: 0.25, ms: 0.86, tr: [2.3] },
      ]);
      for (const u of [0.75, 1.2]) flat('grey', pw, u - 0.02, u + 0.02, 0.9, 1.5, -0.19);
      fbox('grey', pw(0), -0.3, 2.25, 2.75, 3.0, -0.05, 0.9); }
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
      { u0: 0.8, u1: 2.6, y0: 0.6, y1: 3.8, band: true },
      { u0: 12.95, u1: 14.55, y0: 0, y1: 3.3, depth: 0.2, ms: 0.8, tr: [2.55], rm: 'grey' },
      ...ribbons(0.8, Dw - 0.6, [lowRib(2)]),
      { u0: 2.95, u1: 12.75, y0: 0, y1: 8.9, depth: 0.1, ms: 9, rm: 'grey' },
    ]);
    // the south-west entrance (Street View, Wright St): glass doors facing the street under a deep white flat canopy
    // on one slender post, a low landing with a stone cheek wall and steel handrails on its south side
    { const f = pw(0);
      for (const u of [13.55, 13.95]) flat('grey', pw, u - 0.02, u + 0.02, 0.9, 1.5, -0.14);
      fbox('stone', f, 12.0, 16.3, 3.3, 3.75, -0.05, 3.4);                       // canopy slab
      fbox('grey', f, 12.0, 16.3, 3.3, 3.34, 0, 3.42);
      const [px, pz] = [SW - 3.1, CZ + 16.0]; G.grey.push(kit.cyl(0.09, 0.09, 3.3, px, 0, pz, 8));
      const [wx, wz] = toWorld(px, pz); kit.collideCircle(wx, wz, 0.2, 3.3);
      fbox('stone', f, 12.3, 16.0, 0, 0.06, 0, 3.4);                              // landing
      fbox('stone', f, 16.0, 16.35, 0, 0.75, 0, 5.2);                             // cheek wall
      cbox(SW - 5.2, CZ + 16.0, SW, CZ + 16.35, 1.0);
      for (const d of [1.4, 3.2, 5.0]) fbox('grey', f, 16.12, 16.22, 0.75, 1.65, d - 0.03, d + 0.03);
      fbox('grey', f, 16.12, 16.22, 1.62, 1.68, 0.6, 5.1); }
    { const pb = W(-39.2, 21.3), Db = 9.8, f = pb(0);
      gridWall('grey', pb, 0, Db, 0, 9.0, [{ u0: 0.6, u1: Db - 0.6, y0: 0, y1: 8.2, depth: 0.25, ms: 1.4, tr: [3.1, 5.6] }]);
      fbox('grey', f, -0.05, Db + 0.05, 9.0, 9.2, -1.3, 0.05);
      gridWall('grey', N(SW, 21.3), 0, 1.25, 0, 9.0, []); gridWall('grey', S(-39.2, 31.1), 0, 1.25, 0, 9.0, []);
      G.grey.push(kit.extrude([[-39.2, 21.3], [SW, 21.3], [SW, 31.1], [-39.2, 31.1]], 9.0, 9.05)); }
    roofCap([[CX, OS], [PX0, OS], [PX0, PZ1], [XE, PZ1], [XE, XS], [SW, XS], [SW, CZ], [CX, CZ]], HL);
  }

  // ---------------------------------------------------------------- east entrance portal (grey frame, glass; walk-in)
  // Street View (east lawn) and the Grainger Engineering photo from inside: a tall grey frame with a gridded glass
  // wall, one glass door pair near each end (the plans: two vestibules), the building's name in white on the glass
  // beside the doors, and the two sculptures standing in front. The doors are open: the portal's floor runs back to
  // the lobby glass, where the interior is entered.
  {
    const D = PZ1 - PZ0, pf = E(PX1, PZ1), GD = 0.45, gx = PX1 - GD, f = pf(0);
    const DB = [[1.5, 3.9], [11.5, 13.9]], DH = 2.55, TOP = HP - 1.1;   // door bays (u = PZ1 - z), door head, glass top
    gridWall('grey', pf, 0, D, 0, HP, [{ u0: 0.9, u1: D - 0.9, y0: 0, y1: TOP, depth: GD, glass: false }]);
    // glazing with the door openings left open
    const cuts = [0.9, DB[0][0], DB[0][1], DB[1][0], DB[1][1], D - 0.9];
    for (let i = 0; i < cuts.length - 1; i++) flat('glass', pf, cuts[i], cuts[i + 1], i % 2 ? DH : 0, TOP, -GD);
    const ms = [DB[0][0], DB[0][1], 5.42, 6.94, 8.46, 9.98, DB[1][0], DB[1][1]];
    for (const u of ms) fbox('grey', f, u - 0.06, u + 0.06, 0, TOP, -GD - 0.08, -GD + 0.12);
    for (const y of [DH, 6.2]) fbox('grey', f, 0.9, D - 0.9, y - 0.06, y + 0.06, -GD - 0.06, -GD + 0.08);
    // the door pairs: aluminium leaves standing open outward, push bars
    for (const [u0, u1] of DB) for (const [ua, s] of [[u0 + 0.06, 1], [u1 - 0.06, -1]]) {
      // leaf built along x from its hinge, turned into the glass plane (toward the bay's middle), then swung out
      const L = 1.12, pa = pf(ua), th = -Math.PI / 2 - s * 1.2;
      const h = new T.BoxGeometry(L, DH - 0.1, 0.05); h.translate(-L / 2 * s, (DH - 0.1) / 2, 0);
      h.rotateY(th); h.translate(pa.x - pa.nx * GD, 0.02, pa.z); G.glass.push(h);
      const bar = new T.BoxGeometry(L - 0.25, 0.05, 0.1); bar.translate(-L / 2 * s, 1.0, 0);
      bar.rotateY(th); bar.translate(pa.x - pa.nx * GD, 0, pa.z); G.grey.push(bar);
    }
    // inside the portal: floor, soffit, the side walls' inner faces, the lobby's glass wall at the back, and the two
    // glass vestibules behind the doors (inner doors open, as in the interior)
    const YF = GROUND.over, YV = GROUND.on(YF);
    quad('stone', [PX0, YF, PZ0], [PX0, YF, PZ1], [gx, YF, PZ1], [gx, YF, PZ0]);
    quad('grey', [PX0, TOP, PZ0], [gx, TOP, PZ0], [gx, TOP, PZ1], [PX0, TOP, PZ1]);
    quad('grey', [PX0, 0, PZ0 + 0.3], [gx, 0, PZ0 + 0.3], [gx, TOP, PZ0 + 0.3], [PX0, TOP, PZ0 + 0.3]);
    quad('grey', [gx, 0, PZ1 - 0.3], [PX0, 0, PZ1 - 0.3], [PX0, TOP, PZ1 - 0.3], [gx, TOP, PZ1 - 0.3]);
    quad('glass', [PX0, 0, PZ1], [PX0, 0, PZ0], [PX0, TOP, PZ0], [PX0, TOP, PZ1]);
    for (const z of [PZ0 + 1.9, PZ0 + 5.3, PZ0 + 8.7, PZ0 + 12.1]) G.grey.push(kit.box(0.1, TOP, 0.12, PX0 + 0.05, 0, z));
    G.grey.push(kit.box(0.12, 0.12, D - 0.6, PX0 + 0.06, 3.3, (PZ0 + PZ1) / 2));
    const VX = 36.6;
    for (const [u0, u1] of DB) {
      const z0 = PZ1 - u1, z1 = PZ1 - u0;
      for (const z of [z0, z1]) {   // side glass, both faces
        quad('glass', [VX, 0, z], [gx, 0, z], [gx, DH + 0.2, z], [VX, DH + 0.2, z]);
        quad('glass', [gx, 0, z], [VX, 0, z], [VX, DH + 0.2, z], [gx, DH + 0.2, z]);
        G.grey.push(kit.box(gx - VX, 0.08, 0.08, (VX + gx) / 2, DH + 0.2, z));
        G.grey.push(kit.box(0.08, DH + 0.2, 0.08, VX, 0, z));
        cbox(VX, z - 0.05, gx, z + 0.05, 3.0);
      }
      G.grey.push(kit.box(gx - VX + 0.1, 0.12, z1 - z0 + 0.1, (VX + gx) / 2, DH + 0.28, (z0 + z1) / 2));   // vestibule roof
      G.grey.push(kit.box(0.1, 0.1, z1 - z0, VX, DH, (z0 + z1) / 2));                                     // inner door head
      quad('stone', [VX, YV, z0], [VX, YV, z1], [gx, YV, z1], [gx, YV, z0]);
      cbox(VX - 0.05, z0, VX + 0.05, z0 + 0.25, 3.0); cbox(VX - 0.05, z1 - 0.25, VX + 0.05, z1, 3.0);
    }
    // the portal's own footprint (a small separate OSM ring) is made a U, so its floor is walkable; the glass and the
    // vestibules collide as thin boxes
    const fp = kit.footprint('r8840902');
    const part = fp && fp.parts.find(q => q.outer.length <= 8 && q.outer.every(([x]) => x > C[0] + PX0 - 0.6));
    if (part) {
      const U = [[PX0 - 0.2, PZ0], [PX1, PZ0], [PX1, PZ0 + 0.3], [PX0, PZ0 + 0.3], [PX0, PZ1 - 0.3], [PX1, PZ1 - 0.3], [PX1, PZ1], [PX0 - 0.2, PZ1]];
      part.outer.splice(0, part.outer.length, ...U.map(([x, z]) => toWorld(x, z)));
    } else { cbox(PX0, PZ0, PX1, PZ0 + 0.3, HP); cbox(PX0, PZ1 - 0.3, PX1, PZ1, HP); }
    let zc = PZ0 + 0.3;
    for (const [u0, u1] of [...DB].reverse()) { cbox(gx - 0.05, zc, PX1, PZ1 - u1, HP); zc = PZ1 - u0; }
    cbox(gx - 0.05, zc, PX1, PZ1 - 0.3, HP);
    gridWall('grey', S(PX0, PZ1), 0, PX1 - PX0, 0, HP, []);
    gridWall('grey', N(PX1, PZ0), 0, PX1 - PX0, 0, HP, []);
    G.grey.push(kit.extrude([[PX0, PZ0], [PX1, PZ0], [PX1, PZ1], [PX0, PZ1]], HP, HP + 0.12));
    // "Electrical and / Computer / Engineering / Building" in white on the glass beside each door pair (the
    // Grainger Engineering photo shows it, from inside too), here on a dark pane: white on the bare glass was gone
    // once the lobby behind it was lit, and letters cut out of the film broke up on a phone's screen
    for (const [ua, ub] of [[DB[0][1] + 0.12, 5.42], [9.98 + 0.12, DB[1][0]]]) {
      const pa = pf(ua), pb = pf(ub), d = -GD + 0.02, y0 = 1.0, y1 = 1.0 + (ub - ua) * 0.5;
      LQ.push([[pa.x + pa.nx * d, y0, pa.z], [pb.x + pb.nx * d, y0, pb.z], [pb.x + pb.nx * d, y1, pb.z], [pa.x + pa.nx * d, y1, pa.z]]);
    }
    // the two sculptures in front: tall stainless slabs with wavy edges on black plinths, coloured glass ovals set
    // through them (orange from the lawn, blue and teal from inside: the photos)
    const zm = (PZ0 + PZ1) / 2, ax = PX1 + 2.0;
    // the paved apron, from the glass out over the map's walks (no lawn at the open doors): 3 m cells, so it follows the drawn relief
    const ap = (x0, x1, z0, z1) => { for (let k = 0; k < 5; k++) { const a = z0 + (z1 - z0) * k / 5, c = z0 + (z1 - z0) * (k + 1) / 5; quad('stone', [x0, YF, a], [x0, YF, c], [x1, YF, c], [x1, YF, a]); } };
    ap(gx, PX1, PZ0 + 0.3, PZ1 - 0.3); ap(PX1, PX1 + 3.25, PZ0 - 0.6, PZ1 + 0.6); ap(PX1 + 3.25, PX1 + 6.5, PZ0 - 0.6, PZ1 + 0.6);
    [[-0.95, 0.0, 5.0], [0.95, 1.7, 5.4]].forEach(([dz, ph, H], k) => {
      const sh = new T.Shape(), n = 24, side = [];
      const hw = t => 0.36 + 0.17 * Math.cos(2 * Math.PI * (t * 2.15 + ph * 0.1)) + (t > 0.86 ? (t - 0.86) * 2.2 : 0);
      const cl = t => 0.1 * Math.sin(2 * Math.PI * (t * 1.3 + ph));
      for (let i = 0; i <= n; i++) { const t = i / n; side.push([cl(t) + hw(t), t * H]); }
      sh.moveTo(cl(0) - hw(0), 0); side.forEach(([x, y]) => sh.lineTo(x, y));
      for (let i = n; i >= 0; i--) { const t = i / n; sh.lineTo(cl(t) - hw(t), t * H - (i === n ? 0.18 : 0)); }
      const g = new T.ExtrudeGeometry(sh, { depth: 0.32, bevelEnabled: false, curveSegments: 1 });
      g.translate(0, 0, -0.16); g.rotateY(Math.PI / 2); g.translate(ax, 0.85, zm + dz); ART.push([g, '#cfd3d5']);
      ART.push([new T.CylinderGeometry(0.6, 0.9, 0.85, 4, 1).rotateY(Math.PI / 4).scale(0.62, 1, 1).translate(ax, 0.425, zm + dz), '#18191b']);
      for (const [t, w, hh] of [[0.78, 0.36, 0.55], [0.5, 0.28, 0.6], [k ? 0.16 : 0.22, k ? 0.13 : 0.22, k ? 0.3 : 0.48]])
        for (const [sx, col] of [[1, k ? '#e8672c' : '#ea7a34'], [-1, t > 0.6 ? '#2f86e0' : '#1fb5a3']]) {
          const e = new T.CircleGeometry(0.5, 12); e.scale(w * 2, hh * 2, 1); e.rotateY(sx * Math.PI / 2);
          e.translate(ax + sx * 0.165, 0.85 + t * H, zm + dz - cl(t)); ART.push([e, col]);
        }
      const [wx, wz] = toWorld(ax, zm + dz); kit.collideCircle(wx, wz, 0.8, 6.0);
    });
    G.stone.push(kit.box(1.9, 0.175, 3.5, ax, -0.1, zm));   // the footing both stand on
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
    // louvers, hung between the beams, whose tops stand clear of them: laid over the beams they cut each into a row of dots
    for (let x = x0 + 0.4; x < x1; x += 0.8) tbox('grey', 0.6, 0.05, zf - zb + 0.4, x, yt - 0.23, (zf + zb) / 2 - 0.1, 0, 0.55);
  }

  // ---------------------------------------------------------------- rooftop photovoltaic arrays
  function pvRow(xa, xb, zc, yLow, depth = 3.4, tilt = 0.21, mw = 1.05) {
    const rise = depth * Math.sin(tilt), run = depth * Math.cos(tilt);
    const zs = zc + run / 2, zn = zc - run / 2, ys = yLow, yn = yLow + rise;
    tbox('grey', xb - xa, 0.08, depth, (xa + xb) / 2, (ys + yn) / 2 - 0.06, zc, tilt);       // rack frame
    const n = Math.max(1, Math.round((xb - xa) / mw)), w = (xb - xa) / n;
    for (let k = 0; k < n; k++) {
      const a = xa + k * w + 0.03, b = xa + (k + 1) * w - 0.03;
      const za = zs - run * 0.02, zb2 = zs - run * 0.98, ya = ys + rise * 0.02, yb2 = ys + rise * 0.98;
      quad('glass', [a, ya, za], [b, ya, za], [b, yb2, zb2], [a, yb2, zb2]);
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
  if (ART.length) group.add(kit.merge(ART.map(([g, c]) => kit.tint(g, c)), MAT.art));
  // the name on the portal glass: one canvas, white on a dark pane
  const cv = typeof document !== 'undefined' && LQ.length ? document.createElement('canvas') : null;
  if (cv) {
    cv.width = 1024; cv.height = 512;
    const g2 = cv.getContext('2d');
    g2.fillStyle = '#1b2733'; g2.fillRect(0, 0, 1024, 512); g2.fillStyle = '#ffffff'; g2.textBaseline = 'top'; g2.textAlign = 'left';
    g2.font = '600 104px "Helvetica Neue", Helvetica, Arial, sans-serif';
    ['Electrical and', 'Computer', 'Engineering', 'Building'].forEach((t, i) => g2.fillText(t, 44, 20 + i * 122));
    const tex = new T.CanvasTexture(cv);
    tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 8;
    const mat = fogify(new T.MeshStandardMaterial({ map: tex, roughness: 0.6, metalness: 0, side: T.DoubleSide, emissive: new T.Color('#ffffff'), emissiveMap: tex, emissiveIntensity: 0.12 }));
    const pos = [], uv = [];
    for (const [a, b, c, d] of LQ) { pos.push(...a, ...b, ...c, ...a, ...c, ...d); uv.push(0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1); }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    g.computeVertexNormals();
    const m = new T.Mesh(g, mat); m.castShadow = false; m.receiveShadow = true; group.add(m);
  }
  group.rotation.y = ROT;
  group.position.set(C[0], 0, C[1]);
  return { object: group };
}
