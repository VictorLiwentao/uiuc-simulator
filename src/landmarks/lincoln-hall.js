// Lincoln Hall (1911; west addition 1929; restored 2012). Red brick with cream glazed terracotta, on the west side
// of the Main Quad. Four storeys: a limestone base, a ground floor of banded (rusticated) brick with triple windows,
// a terracotta belt course, then two-storey terracotta window frames holding triple sashes with a sculpted
// spandrel panel between floors (scenes from Lincoln's life on the east front, quotation panels with portrait
// medallions on the north and south sides). Plain brick frieze with bronze plaques at the corners, a verdigris
// copper frieze and a deep bracketed copper eave under a low hipped roof. East (quad) front: a projecting
// entrance between brick piers, a terracotta portal with a big leaded fanlight, a balustraded balcony above, bronze
// lamp standards on the step cheeks. The doors stand open on the marble foyer and MacNeil's bronze Lincoln bust.
// West (Wright Street) side: a brick carriage porch with three arches. Two light courts (OSM holes).
export const meta = {
  name: 'Lincoln Hall',
  osm: ['r11741953'],
  flyover: { r: 82, h: 24, y: 9, a0: Math.PI / 2 - 0.45, center: [-84, 81] },
};

export function build(kit) {
  const { THREE } = kit;
  const group = new THREE.Group();
  const fp = kit.footprint('r11741953');
  if (!fp) return { object: group };
  const outer = fp.outer, holes = fp.holes || [];
  const B = [], S = [], G = [], M = []; // brick, terracotta/limestone, glass/bronze, copper + roof

  // ---------------------------------------------------------------- levels (m above grade)
  const FL = 1.15;            // ground floor / top of limestone base
  const SK = 0.3;             // facade skin thickness (window reveal depth)
  const BELT0 = 5.0, BELT1 = 5.45;
  const W2 = [5.95, 8.7], W3 = [10.3, 12.95], FR1 = 13.4; // upper window spans, frame head top
  const BAND0 = 14.95, ETOP = 15.5;                       // copper frieze, top of walls
  const SOF0 = 15.5, SOF1 = 15.7, FAS1 = 16.02, RIDGE = 18.6;
  const WW = 2.9;             // upper window width (inside the terracotta frame)
  const AS = 5.9, AR = 2.2;   // east portal: fanlight springing height and radius

  // ---------------------------------------------------------------- geometry helpers
  const V3 = THREE.Vector3;
  const pip = (x, z, r) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [xi, zi] = r[i], [xj, zj] = r[j]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c; } return c; };
  const inSolid = (x, z) => pip(x, z, outer) && !holes.some(h => pip(x, z, h));
  // local frame on a wall edge: u along the edge, y up, w outward (right-handed so winding survives)
  function frameOf(a, b, isOut = (x, z) => !inSolid(x, z)) {
    let tx = b[0] - a[0], tz = b[1] - a[1]; const L = Math.hypot(tx, tz); tx /= L; tz /= L;
    const mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2;
    if (!isOut(mx - tz * 0.3, mz + tx * 0.3)) return frameOf(b, a, () => true);
    const nx = -tz, nz = tx;
    const m = new THREE.Matrix4().makeBasis(new V3(tx, 0, tz), new V3(0, 1, 0), new V3(nx, 0, nz)).setPosition(a[0], 0, a[1]);
    return { m, L, ang: Math.atan2(tz, tx), P: (u, w) => [a[0] + tx * u + nx * w, a[1] + tz * u + nz * w], U: (x, z) => (x - a[0]) * tx + (z - a[1]) * tz };
  }
  // box without its back (-w) face: facade ornaments sit on a wall, their backs never show
  const fbox = (w, h, d, x, y, z) => { const g = new THREE.BoxGeometry(w, h, d); g.setIndex(Array.from(g.index.array).slice(0, 30)); g.clearGroups(); return g.translate(x, y + h / 2, z); };
  // keep only some faces of a box (BoxGeometry face order: +x -x +y -y +z -z)
  const pbox = (faces, w, h, d, x, y, z) => { const g = new THREE.BoxGeometry(w, h, d), ia = g.index.array, idx = []; for (const f of faces) for (let k = 0; k < 6; k++) idx.push(ia[f * 6 + k]); g.setIndex(idx); g.clearGroups(); return g.translate(x, y + h / 2, z); };
  const strip = (w, h, d, x, y, z) => pbox([2, 3, 4], w, h, d, x, y, z);   // long thin band: top, bottom, front
  // medallion: drum + front cap only
  const roundel = (r, d, x, y, z, seg = 8) => { const g = new THREE.CylinderGeometry(r, r, d, seg, 1); g.setIndex(Array.from(g.index.array).slice(0, seg * 9)); g.clearGroups(); return g.rotateX(Math.PI / 2).translate(x, y, z + d / 2); };
  const L_ = (F, arr) => (g) => arr.push(g.applyMatrix4(F.m));
  function slab(F, u0, u1, y0, y1, holeList, arr, w0 = -SK, depth = SK) {
    const sh = new THREE.Shape();
    sh.moveTo(u0, y0); sh.lineTo(u1, y0); sh.lineTo(u1, y1); sh.lineTo(u0, y1); sh.lineTo(u0, y0);
    for (const h of holeList) {
      const p = new THREE.Path(), a = h.u - h.w / 2, b = h.u + h.w / 2;
      if (h.arch) { p.moveTo(a, h.y0); p.lineTo(b, h.y0); p.lineTo(b, h.ys); p.absarc(h.u, h.ys, h.w / 2, 0, Math.PI, false); p.lineTo(a, h.y0); }
      else { p.moveTo(a, h.y0); p.lineTo(b, h.y0); p.lineTo(b, h.y1); p.lineTo(a, h.y1); p.lineTo(a, h.y0); }
      sh.holes.push(p);
    }
    const g = new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: false, curveSegments: 10 });
    g.translate(0, 0, w0); arr.push(F ? g.applyMatrix4(F.m) : g);
    return g;
  }
  // sloped roof band between two rings (same vertex count), always facing up
  function roofBand(r0, y0, r1, y1, arr) {
    const pos = [], n = r0.length;
    const tri = (a, b, c) => {
      const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
      if (uz * vx - ux * vz < 0) pos.push(...a, ...c, ...b); else pos.push(...a, ...b, ...c);
    };
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      const a0 = [r0[i][0], y0, r0[i][1]], a1 = [r0[j][0], y0, r0[j][1]], b0 = [r1[i][0], y1, r1[i][1]], b1 = [r1[j][0], y1, r1[j][1]];
      tri(a0, a1, b1); tri(a0, b1, b0);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
    arr.push(g);
  }

  // ---------------------------------------------------------------- the four main corners (roof follows these)
  const pick = (f) => outer.reduce((best, p) => (f(p) > f(best) ? p : best), outer[0]);
  const NE = pick(p => p[0] - p[1]), SE = pick(p => p[0] + p[1]), SW = pick(p => p[1] - p[0]), NW = pick(p => -p[0] - p[1]);
  const ROOF = [NE, SE, SW, NW];
  const RC = [(NE[0] + SE[0] + SW[0] + NW[0]) / 4, (NE[1] + SE[1] + SW[1] + NW[1]) / 4];

  // ---------------------------------------------------------------- core mass, with a foyer notch behind the east doors
  const east = frameOf(NE, SE);
  const ENT_U = east.L / 2;              // entrance on the middle of the east front (the quad walk meets it here)
  const NOTCH_W = 4.8, NOTCH_D = 5.6;
  const core = kit.offset(outer, -SK);
  {
    const iNE = outer.indexOf(NE), iSE = outer.indexOf(SE);
    const pts = [east.P(ENT_U - NOTCH_W / 2, -SK), east.P(ENT_U - NOTCH_W / 2, -SK - NOTCH_D), east.P(ENT_U + NOTCH_W / 2, -SK - NOTCH_D), east.P(ENT_U + NOTCH_W / 2, -SK)];
    // insert between the two east corners in ring order
    const n = outer.length, d2 = (p) => (p[0] - NE[0]) ** 2 + (p[1] - NE[1]) ** 2;
    if (d2(pts[0]) > d2(pts[3])) pts.reverse();                 // order from the NE corner towards SE
    if ((iNE + 1) % n === iSE) core.splice(iNE + 1, 0, ...pts);
    else if ((iSE + 1) % n === iNE) core.splice(iSE + 1, 0, ...pts.reverse());
  }
  B.push(kit.extrude(core, 0, ETOP, holes));
  // foyer ceiling block (fills the notch above the doors) and its interior lining
  {
    const add = L_(east, B), addS = L_(east, S), addG = L_(east, G);
    add(kit.box(NOTCH_W + 0.2, ETOP - 4.2, NOTCH_D, ENT_U, 4.2, -SK - NOTCH_D / 2));
    const zc = -SK - NOTCH_D / 2;
    addS(kit.box(NOTCH_W, 0.03, NOTCH_D, ENT_U, 4.17, zc));                                  // ceiling
    for (const s of [-1, 1]) addS(kit.box(0.06, 4.2 - FL, NOTCH_D, ENT_U + s * (NOTCH_W / 2 - 0.03), FL, zc)); // marble walls
    addS(kit.box(NOTCH_W, 4.2 - FL, 0.06, ENT_U, FL, -SK - NOTCH_D + 0.03));                 // back wall
    for (const s of [-1, 1]) for (const d of [1.3, 3.5]) {                                    // marble columns
      addS(kit.cyl(0.2, 0.2, 2.9, 0, FL, 0, 10, true).translate(ENT_U + s * 1.85, 0, -SK - d));
      addS(kit.box(0.5, 0.15, 0.5, ENT_U + s * 1.85, FL + 2.88, -SK - d));
    }
    // steps up to the bust, pedestal, bust (bronze) in a niche
    for (let i = 0; i < 3; i++) addS(kit.box(2.2 - i * 0.3, 0.16 * (i + 1), 1.2 - i * 0.3, ENT_U, FL, -SK - NOTCH_D + 0.6 - i * 0.15 + 0.15));
    const by = FL + 0.48, bz = -SK - NOTCH_D + 0.55;
    addS(kit.box(0.55, 0.95, 0.5, ENT_U, by, bz));
    addS(kit.box(0.7, 0.1, 0.6, ENT_U, by + 0.95, bz));
    addG(kit.box(1.3, 2.0, 0.04, ENT_U, by + 0.6, -SK - NOTCH_D + 0.07));                     // dark niche back
    // bronze bust, a little over life size
    const hy = by + 1.05, bust = [];
    bust.push(new THREE.SphereGeometry(0.34, 10, 6).scale(1.25, 0.6, 0.75).translate(0, 0.2, 0));   // shoulders
    bust.push(kit.cyl(0.09, 0.11, 0.25, 0, 0.3, 0, 8));                                             // neck
    bust.push(new THREE.SphereGeometry(0.15, 10, 8).scale(0.9, 1.15, 1).translate(0, 0.68, 0.02));  // head
    bust.push(new THREE.SphereGeometry(0.11, 8, 6).scale(1, 1.1, 0.9).translate(0, 0.53, 0.07));    // beard
    bust.push(kit.box(0.04, 0.07, 0.06, 0, 0.66, 0.17));                                            // the nose
    for (const g of bust) addG(g.scale(1.3, 1.3, 1.3).translate(ENT_U, hy, bz));
  }

  // ---------------------------------------------------------------- limestone base, copper frieze
  S.push(kit.extrude(kit.offset(outer, 0.08), 0, FL, holes.map(h => kit.offset(h, -0.08))));
  M.push(kit.extrude(kit.offset(outer, 0.08), BAND0, ETOP, holes.map(h => kit.offset(h, -0.08))));

  // ---------------------------------------------------------------- facades
  const CP = 2.6, FW = WW + 0.68;
  function bayCentres(L, n) {
    if (!n) n = Math.max(1, Math.floor((L - 2 * CP + 2.4) / 6.0));
    const p = n > 1 ? (L - 2 * CP - FW) / (n - 1) : 0;
    return Array.from({ length: n }, (_, i) => (n > 1 ? CP + FW / 2 + i * p : L / 2));
  }
  function upperBay(F, u, onlyTop = false) {
    const s = L_(F, S), g = L_(F, G);
    const y0 = onlyTop ? W3[0] : W2[0];
    g(fbox(WW, W3[1] - y0, 0.04, u, y0, -SK + 0.05));                                      // glass (behind spandrel too)
    for (const k of [-1, 1]) s(fbox(0.1, W3[1] - y0, 0.07, u + k * WW / 6, y0, -SK + 0.1)); // mullions
    for (const [a, b] of onlyTop ? [W3] : [W2, W3]) s(fbox(WW, 0.08, 0.07, u, a + (b - a) * 0.62, -SK + 0.1));
    s(fbox(WW + 0.9, 0.42, 0.3, u, W3[1], 0.15));                                          // frame head
    s(fbox(WW + 1.1, 0.06, 0.38, u, W3[1] + 0.42, 0.19));
    if (onlyTop) return;
    for (const k of [-1, 1]) s(fbox(0.34, W3[1] - BELT1, 0.16, u + k * (WW / 2 + 0.17), BELT1, 0.08)); // jambs
    s(fbox(WW, W3[0] - W2[1], 0.1, u, W2[1], 0.05));                                       // sculpted spandrel
    s(fbox(WW - 0.5, 0.9, 0.06, u, W2[1] + 0.35, 0.12));                                   // relief field
    s(fbox(FW, 0.14, 0.22, u, W2[1] - 0.06, 0.11));
    s(fbox(FW + 0.1, 0.14, 0.26, u, W3[0] - 0.12, 0.13));                                  // 3rd-floor sill
    s(fbox(WW + 0.3, 0.12, 0.2, u, W2[0] - 0.12, 0.1));                                    // 2nd-floor sill
    for (const k of [-1, 1]) s(roundel(0.32, 0.1, u + k * (WW / 2 + 0.17), (W2[1] + W3[0]) / 2, 0.16));
  }
  function groundBay(F, u) {
    const s = L_(F, S), g = L_(F, G), b = L_(F, B);
    g(fbox(3.0, 2.65, 0.04, u, 1.85, -SK + 0.05));
    for (const k of [-1, 1]) b(fbox(0.13, 2.65, 0.08, u + k * 0.5, 1.85, -SK + 0.1));        // red-painted frames
    b(fbox(3.0, 0.1, 0.08, u, 3.7, -SK + 0.1));
    s(fbox(3.45, 0.15, 0.26, u, 1.7, 0.12));                                                // sill
    b(fbox(3.3, 0.3, 0.07, u, 4.5, 0.035));                                                 // soldier-course head
  }
  function plaque(F, u) {
    const m = L_(F, M);
    m(fbox(1.0, 1.3, 0.1, u, 13.55, 0.05));
    m(fbox(0.8, 1.0, 0.06, u, 13.7, 0.12));
    m(fbox(0.34, 0.34, 0.16, u, 14.55, 0.12));                                              // lion head
    m(fbox(0.3, 0.25, 0.12, u, 13.35, 0.06));
  }
  // rustication bands on the ground-floor brick between openings
  function rustication(F, gaps) {
    const b = L_(F, B);
    for (const [u0, u1] of gaps) if (u1 - u0 > 0.2) for (let y = FL + 0.3; y < BELT0 - 0.1; y += 0.42) b(strip(u1 - u0, 0.1, 0.035, (u0 + u1) / 2, y, 0.0175));
  }
  function gapsBetween(L, spans) {
    const s = spans.slice().sort((a, b) => a[0] - b[0]), out = []; let u = -0.05;
    for (const [a, b] of s) { if (a > u) out.push([u, a]); u = Math.max(u, b); }
    if (u < L + 0.05) out.push([u, L + 0.05]);
    return out;
  }

  // generic facade on one outer edge. cfg: { n, entrance, porch: [u0,u1], corners: [bool,bool] }
  function facade(F, cfg = {}) {
    const L = F.L, us = bayCentres(L, cfg.n), holeList = [], gfSpans = [];
    const entIdx = cfg.entrance ? Math.floor(us.length / 2) : -1;
    if (cfg.entrance) us[entIdx] = cfg.entrance;
    us.forEach((u, i) => {
      if (i === entIdx) return;
      const porchHit = cfg.porch && u + 1.6 > cfg.porch[0] && u - 1.6 < cfg.porch[1];
      if (!porchHit) { holeList.push({ u, w: 3.0, y0: 1.85, y1: 4.5 }); groundBay(F, u); gfSpans.push([u - 1.65, u + 1.65]); }
      holeList.push({ u, w: WW, y0: W2[0], y1: W2[1] }, { u, w: WW, y0: W3[0], y1: W3[1] });
      upperBay(F, u);
    });
    if (cfg.entrance) { const u = cfg.entrance; holeList.push({ u, w: 2 * AR, y0: FL, ys: AS, arch: true }, { u, w: WW, y0: W3[0], y1: W3[1] }); gfSpans.push([u - 4.4, u + 4.4]); }
    if (cfg.porch) gfSpans.push([cfg.porch[0] + 1.2, cfg.porch[1] - 1.2]);
    slab(F, 0, L, FL, BAND0 + 0.05, holeList, B);
    rustication(F, gapsBetween(L, gfSpans));
    // terracotta belt course (broken at the portal)
    const belts = cfg.entrance ? [[-0.15, cfg.entrance - 4.3], [cfg.entrance + 4.3, L + 0.15]] : [[-0.15, L + 0.15]];
    for (const [a, b] of belts) { L_(F, S)(pbox([0, 1, 2, 3, 4], b - a, BELT1 - BELT0, 0.17 + SK, (a + b) / 2, BELT0, (0.17 - SK) / 2)); L_(F, S)(fbox(b - a, 0.1, 0.24 + SK, (a + b) / 2, BELT1 - 0.12, (0.24 - SK) / 2)); }
    const [cA, cB] = cfg.corners || [true, true];
    if (cA) plaque(F, 1.3);
    if (cB) plaque(F, L - 1.3);
  }

  // ---------------------------------------------------------------- east entrance pavilion
  function entrance(F, uc) {
    const b = L_(F, B), s = L_(F, S), g = L_(F, G);
    const PJ = 0.5, PW = 8.6, PRW = 1.65, ENT0 = 8.55, ENT1 = 9.4;
    for (const k of [-1, 1]) {
      const up = uc + k * (PW / 2 - PRW / 2);
      b(fbox(PRW, ENT0 - FL, PJ + SK, up, FL, (PJ - SK) / 2));                            // brick piers
      s(fbox(PRW + 0.3, FL, PJ + 0.3, up, 0, (PJ + 0.3) / 2 - 0.1));                         // pier base
      s(fbox(PRW + 0.12, BELT1 - BELT0, PJ + 0.17, up, BELT0, (PJ + 0.17) / 2));             // belt across piers
      s(fbox(1.15, 1.4, 0.14, up, 6.85, PJ + 0.07));                                         // owl / eagle cartouche
      s(roundel(0.38, 0.12, up, 7.6, PJ + 0.12, 10));
      s(fbox(0.5, 0.3, 0.2, up, 8.2, PJ + 0.16));
      s(fbox(0.4, 0.3, 0.18, up, 6.6, PJ + 0.1));
      for (const kk of [-1, 1]) s(fbox(0.34, W3[1] - ENT1 - 0.22, 0.16, uc + kk * (WW / 2 + 0.17), ENT1 + 0.22, 0.08)); // 3rd-floor jambs
      // bronze lamp standards on the step cheeks
      const ul = uc + k * 3.35, wl = PJ + 1.55;
      s(fbox(0.95, 1.25, 1.9, ul, 0, PJ + 0.95));
      s(fbox(1.1, 0.12, 2.05, ul, 1.25, PJ + 0.97));
      g(fbox(0.5, 0.35, 0.5, ul, 1.37, wl));
      g(kit.cyl(0.07, 0.12, 2.1, ul, 1.72, wl, 8));
      g(kit.cyl(0.18, 0.1, 0.25, ul, 3.75, wl, 8));
      s(new THREE.SphereGeometry(0.22, 10, 6).scale(1, 1.3, 1).translate(ul, 4.25, wl));
      g(kit.cyl(0.05, 0.12, 0.18, ul, 4.5, wl, 8));
    }
    upperBay(F, uc, true);
    const ex = (sh, w0, d) => { const geo = new THREE.ExtrudeGeometry(sh, { depth: d, bevelEnabled: false, curveSegments: 12 }); geo.translate(0, 0, w0); return geo; };
    // terracotta portal face: rectangle with the door-and-fanlight opening cut out
    {
      const a = uc - 2.6, c = uc + 2.6, R = AR;
      const sh = new THREE.Shape(); sh.moveTo(a, FL); sh.lineTo(c, FL); sh.lineTo(c, ENT0); sh.lineTo(a, ENT0); sh.lineTo(a, FL);
      const p = new THREE.Path(); p.moveTo(uc - R, FL); p.lineTo(uc + R, FL); p.lineTo(uc + R, AS); p.absarc(uc, AS, R, 0, Math.PI, false); p.lineTo(uc - R, FL);
      sh.holes.push(p); s(ex(sh, 0, 0.16));
      // archivolt and keystone
      const ar = new THREE.Shape(); ar.moveTo(uc - R - 0.36, AS); ar.absarc(uc, AS, R + 0.36, Math.PI, 0, true); ar.lineTo(uc + R, AS); ar.absarc(uc, AS, R, 0, Math.PI, false); ar.lineTo(uc - R - 0.36, AS);
      s(ex(ar, 0.16, 0.14));
      s(fbox(0.55, 0.75, 0.36, uc, AS + R - 0.1, 0.18));                                     // keystone
      for (const k of [-1, 1]) {
        s(fbox(0.3, AS - FL, 0.3, uc + k * (R + 0.15), FL, 0.15));                             // door pilasters
        s(fbox(0.5, 0.3, 0.36, uc + k * (R + 0.15), AS - 0.3, 0.18));
      }
      s(fbox(2 * R, 0.5, 0.3, uc, 4.2, 0.0));                                                 // lintel over the doors
      // entablature across the pavilion, balcony and balustrade
      s(fbox(PW + 0.2, ENT1 - ENT0 - 0.2, PJ + 0.36, uc, ENT0, (PJ + 0.36) / 2 - 0.02));
      s(fbox(PW + 0.5, 0.2, PJ + 0.62, uc, ENT1 - 0.2, (PJ + 0.62) / 2 - 0.02));
      for (let i = 0; i < 20; i++) s(pbox([0, 1, 3, 4], 0.14, 0.16, 0.16, uc - 4.2 + i * 0.442, ENT1 - 0.36, PJ + 0.4)); // dentils
      s(fbox(5.6, 0.22, 1.25, uc, ENT1, 0.62));                                                // balcony slab
      s(fbox(5.2, 0.12, 0.22, uc, ENT1 + 0.92, 1.1)); s(fbox(5.2, 0.1, 0.26, uc, ENT1 + 0.22, 1.1));
      for (const k of [-1, 1]) s(fbox(0.32, 0.8, 0.32, uc + k * 2.6, ENT1 + 0.22, 1.08));
      for (let i = 0; i < 13; i++) s(kit.cyl(0.055, 0.085, 0.6, uc - 2.15 + i * 0.358, ENT1 + 0.32, 1.1, 6, true));
      for (const k of [-1, 1]) s(fbox(0.25, 0.8, 1.05, uc + k * 2.6, ENT1 + 0.22, 0.52));       // balcony returns
    }
    // fanlight + transom glass, leading bars
    {
      const R = AR, zg = -SK + 0.04;
      g(fbox(2 * R, AS - 4.7, 0.04, uc, 4.7, zg));
      g(new THREE.CircleGeometry(R, 12, 0, Math.PI).translate(uc, AS, zg + 0.02));
      for (const k of [-0.5, 0.5]) s(fbox(0.08, R * 0.8 + AS - 4.7, 0.06, uc + k * R * 0.6, 4.7, zg + 0.05));
      for (const a of [Math.PI / 6, Math.PI / 3, Math.PI / 2, 2 * Math.PI / 3, 5 * Math.PI / 6]) {
        const bar = new THREE.BoxGeometry(0.06, R, 0.05); bar.translate(0, R / 2, 0); bar.rotateZ(a - Math.PI / 2); bar.translate(uc, AS, zg + 0.06); s(bar);
      }
      s(fbox(2 * R, 0.08, 0.06, uc, AS - 0.04, zg + 0.05));
      for (const k of [-1, 0, 1]) s(fbox(0.07, AS - 4.7, 0.06, uc + k * 1.47, 4.7, zg + 0.05));
      // three door pairs: outer pairs closed, centre pair standing open into the foyer
      const DT = 4.2;
      for (const k of [-1, 1]) {
        b(fbox(0.16, DT - FL, 0.2, uc + k * 0.68, FL, -SK + 0.1));
        b(fbox(0.16, DT - FL, 0.2, uc + k * 2.12, FL, -SK + 0.1));
        g(fbox(1.28, 2.1, 0.04, uc + k * 1.4, FL + 0.75, -SK + 0.15));
        b(fbox(1.32, 0.75, 0.08, uc + k * 1.4, FL, -SK + 0.13));
        b(fbox(1.32, 0.2, 0.08, uc + k * 1.4, DT - 0.35, -SK + 0.13));
        // open leaf: hinged at the centre-door jamb, swung ~75 deg inward
        const leaf = new THREE.BoxGeometry(0.6, DT - FL - 0.2, 0.06); leaf.translate(-k * 0.3, (DT - FL - 0.2) / 2, 0);
        leaf.rotateY(-k * 1.3); leaf.translate(uc + k * 0.6, FL, -SK - 0.05); g(leaf);
      }
      b(fbox(2 * R, 0.15, 0.2, uc, DT - 0.05, -SK + 0.1));                                     // transom bar
    }
    // steps (landing + four treads) between the cheek pedestals
    const NST = 5, RISE = FL / NST, RUN = 0.38;
    for (let k = 0; k < NST; k++) s(kit.box(5.6, FL - k * RISE, PJ + k * RUN + 0.3, uc, 0, (PJ + k * RUN - 0.3) / 2));
    // colliders: piers, pedestals/steps block
    const [px, pz] = F.P(uc, PJ / 2 + 0.6);
    kit.collideBox(px, pz, PW + 0.4, PJ + 1.4 + 2.0, F.ang, 1.2);
    for (const k of [-1, 1]) { const [qx, qz] = F.P(uc + k * 3.35, PJ + 1.55); kit.collideCircle(qx, qz, 0.6, 5); }
  }

  // ---------------------------------------------------------------- west carriage porch (Wright Street)
  function porch(F, uc) {
    const b = L_(F, B), s = L_(F, S);
    const PW = 9.4, PD = 5.2, T = 0.6, H = 5.4;
    const u0 = uc - PW / 2, u1 = uc + PW / 2;
    // front (outward) arcade wall
    const sh = new THREE.Shape(); sh.moveTo(u0, 0); sh.lineTo(u1, 0); sh.lineTo(u1, H); sh.lineTo(u0, H); sh.lineTo(u0, 0);
    const p = new THREE.Path(), r = 2.1; p.moveTo(uc - r, 0); p.lineTo(uc + r, 0); p.lineTo(uc + r, 2.9); p.absarc(uc, 2.9, r, 0, Math.PI, false); p.lineTo(uc - r, 0); sh.holes.push(p);
    const fg = new THREE.ExtrudeGeometry(sh, { depth: T, bevelEnabled: false, curveSegments: 10 }); fg.translate(0, 0, PD - T); b(fg);
    // side walls with the drive-through arches
    for (const uSide of [u0 + T, u1]) {
      const ss = new THREE.Shape(); ss.moveTo(0, 0); ss.lineTo(PD, 0); ss.lineTo(PD, H); ss.lineTo(0, H); ss.lineTo(0, 0);
      const q = new THREE.Path(), rr = 1.65, qc = PD / 2 - 0.1; q.moveTo(qc - rr, 0); q.lineTo(qc + rr, 0); q.lineTo(qc + rr, 2.8); q.absarc(qc, 2.8, rr, 0, Math.PI, false); q.lineTo(qc - rr, 0); ss.holes.push(q);
      const sg = new THREE.ExtrudeGeometry(ss, { depth: T, bevelEnabled: false, curveSegments: 10 }); sg.rotateY(-Math.PI / 2); sg.translate(uSide, 0, 0); b(sg);
    }
    // limestone trim: base, impost band, archivolts, cornice and parapet coping; flat roof
    s(fbox(PW + 0.4, 0.45, PD + 0.4, uc, H, PD / 2 + 0.2));
    s(fbox(PW + 0.1, 0.7, PD + 0.1, uc, H + 0.45, PD / 2 + 0.05));
    s(fbox(PW + 0.3, 0.14, PD + 0.3, uc, H + 1.15, PD / 2 + 0.15));
    s(fbox(1.4, 0.7, 0.2, uc, H - 0.75, PD + 0.1));
    const col = (ua, ub, wa, wb) => { const [x, z] = F.P((ua + ub) / 2, (wa + wb) / 2); kit.collideBox(x, z, ub - ua, wb - wa, F.ang, 6); };
    col(u0, uc - 2.1, PD - T, PD); col(uc + 2.1, u1, PD - T, PD);
    for (const [ua, ub] of [[u0, u0 + T], [u1 - T, u1]]) { col(ua, ub, 0, 0.85); col(ua, ub, 4.15, PD); }
  }

  // ---------------------------------------------------------------- lay out every outer edge
  const n = outer.length, corners = new Set([NE, SE, SW, NW]);
  for (let i = 0; i < n; i++) {
    const a = outer[i], b = outer[(i + 1) % n];
    const F = frameOf(a, b);
    if (F.L < 3) { slab(F, 0, F.L, FL, BAND0 + 0.05, [], B); continue; }
    const isEast = (a === NE && b === SE) || (a === SE && b === NE);
    const isCorner = (pt) => [...corners].some(c => Math.hypot(c[0] - pt[0], c[1] - pt[1]) < 0.05);
    const cfgCorners = [isCorner(F.P(0, 0)), isCorner(F.P(F.L, 0))];
    if (isEast) {
      facade(F, { n: 11, entrance: ENT_U, corners: cfgCorners });
      entrance(F, ENT_U);
    } else if (F.L > 30 && Math.abs(a[0] - b[0]) < 3) {
      // west middle segment: carriage porch on the drive at its centre
      const pu = F.L / 2;
      facade(F, { porch: [pu - 4.7, pu + 4.7], corners: cfgCorners });
      porch(F, pu);
    } else {
      facade(F, { n: F.L > 50 ? 10 : undefined, corners: cfgCorners });
    }
  }

  // ---------------------------------------------------------------- light courts: plain brick walls with window bands
  for (const h of holes) for (let i = 0; i < h.length; i++) {
    const a = h[i], b = h[(i + 1) % h.length], F = frameOf(a, b);
    if (F.L < 2.5) continue;
    for (const [y0, y1] of [[1.9, 4.4], W2, W3]) L_(F, G)(fbox(F.L - 2.2, y1 - y0, 0.04, F.L / 2, y0, 0.02));
    L_(F, S)(fbox(F.L, 0.3, 0.12, F.L / 2, BELT0, 0.06));
  }

  // ---------------------------------------------------------------- bracketed copper eave and low hipped roof
  {
    const courtEave = holes.map(h => kit.offset(h, -0.6));
    M.push(kit.extrude(kit.offset(ROOF, 1.45), SOF0, SOF1, courtEave));
    M.push(kit.extrude(kit.offset(ROOF, 1.55), SOF1, FAS1, courtEave));
    M.push(kit.extrude(kit.offset(ROOF, 1.62), FAS1 - 0.06, FAS1 + 0.05, courtEave));         // gutter lip
    const inner = kit.offset(ROOF, -5.4);
    roofBand(kit.offset(ROOF, 1.5), FAS1, inner, RIDGE, M);
    const courtTop = holes.map(h => kit.offset(h, 6.0));
    holes.forEach((h, i) => roofBand(kit.offset(h, -0.6), ETOP + 0.05, courtTop[i], RIDGE, M));
    const capShape = new THREE.Shape(inner.map(([x, z]) => new THREE.Vector2(x, -z)));
    for (const ct of courtTop) capShape.holes.push(new THREE.Path(ct.map(([x, z]) => new THREE.Vector2(x, -z))));
    const cap = new THREE.ShapeGeometry(capShape); cap.rotateX(-Math.PI / 2); cap.translate(0, RIDGE, 0); M.push(cap);
    // brackets under the soffit along the four main sides
    const dc = (x, z) => (x - RC[0]) ** 2 + (z - RC[1]) ** 2;
    for (let i = 0; i < 4; i++) {
      const a = ROOF[i], b = ROOF[(i + 1) % 4], md = dc((a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
      const F = frameOf(a, b, (x, z) => dc(x, z) > md);
      const nb = Math.floor((F.L + 2.4) / 1.3);
      for (let k = 0; k <= nb; k++) {
        const u = -1.2 + k * (F.L + 2.4) / nb;
        L_(F, M)(pbox([0, 1, 3, 4], 0.2, 0.42, 2.6, u, SOF0 - 0.42, 0.05));
      }
    }
  }

  // ---------------------------------------------------------------- materials and meshes
  const brick = kit.material({ color: '#8a4635', kind: 0, top: '#8e4c39', y0: 0, y1: 15 });
  const terra = kit.material({ color: '#d6cdb7', kind: 2, top: '#ded6c3', y0: 0, y1: 14 });
  const glass = kit.material({ color: '#1d262b', kind: 4 });
  // verdigris copper (frieze, plaques, brackets, eave) below ~16.2 m, weathered grey-green roof above
  const copper = kit.material({ color: '#5b9482', top: '#5d6865', kind: 5, y0: 16.1, y1: 16.5, rough: 0.62, metal: 0.3 });
  group.add(kit.merge(B, brick), kit.merge(S, terra), kit.merge(G, glass), kit.merge(M, copper));

  const [ix, iz] = east.P(ENT_U, 4.8);
  return { object: group, interact: [{ id: 'lincoln', x: ix, z: iz, r: 4, label: "Step inside and rub Lincoln's nose" }] };
}
