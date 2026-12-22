// Lincoln Hall (1911; west addition 1929; restored 2012). Red brick with cream glazed terracotta, on the west side
// of the Main Quad. Four storeys: a limestone base, a ground floor of banded (rusticated) brick with triple windows,
// a terracotta belt course, then two-storey terracotta window frames holding triple sashes with a sculpted
// spandrel panel between floors (scenes from Lincoln's life on the east front, quotation panels with portrait
// medallions on the north and south sides). Plain brick frieze with bronze plaques at the corners, a verdigris
// copper frieze and a deep bracketed copper eave under a low hipped roof. East (quad) front: a projecting
// entrance between brick piers, a terracotta portal with a big leaded fanlight, a balustraded balcony above, bronze
// lamp standards on the step cheeks, six granite steps. "LINCOLN · HALL" is cut in the frieze under the balcony, and
// the eagle cartouches either side read "A.D. 1809" and "A.D. 1865" (photos). The doors: copper frames, four glazed
// leaves (single, double, single) under a copper lattice transom with an oval medallion. West (Wright Street) side:
// a brick carriage porch with three arches over the west door. Two light courts (OSM holes). Four corner entrances
// (north and south ends of the east and west wings): terracotta-lined porches with consoles, copper frames with
// sidelights and transom, wood double doors, a globe lamp, two steps up. Every door here is a door into the interior
// (src/interiors/lincoln-hall.js, meta.doors in the same places).
import { fogify } from '../env.js';
import { raisedStrip } from '../surface.js';

// the doors (world x, z; as in the interior's meta.doors): 0 east (Quad), 1 west (Wright St), 2-5 the corners
const DOORS = [[-51.65, 80.95], [-114.3, 81.7], [-63.6, 44.96], [-62.76, 117.3], [-115.55, 53.85], [-114.8, 109.6]];
export const meta = {
  name: 'Lincoln Hall',
  osm: ['r11741953'],
  flyover: { r: 82, h: 24, y: 9, a0: Math.PI / 2 - 0.45, center: [-84, 81] },
};

export function* build(kit) {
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

  // ---------------------------------------------------------------- core mass
  const east = frameOf(NE, SE);
  const ENT_U = Math.max(6, Math.min(east.L - 6, east.U(DOORS[0][0], DOORS[0][1])));   // the east door (door 0)
  const core = kit.offset(outer, -SK);
  B.push(kit.extrude(core, 0, ETOP, holes));

  // ---------------------------------------------------------------- textured parts: lettering, lattice, copper and oak
  // (one canvas atlas, one extra mesh): every quad or box pushed here gets its uv from an atlas cell
  const TX = { pos: [], uv: [] }, AW = 1024, AH = 512;
  const CELL = { name: [0, 0, 1024, 96], ad1: [0, 96, 128, 128], ad2: [128, 96, 128, 128], lattice: [256, 96, 256, 96], key: [512, 96, 256, 32], copper: [776, 100, 24, 24], oak: [808, 100, 24, 24], oakD: [840, 100, 24, 24], medal: [872, 96, 64, 80], red: [944, 100, 24, 24], fan: [0, 256, 512, 256], carve: [512, 256, 96, 256], egg: [640, 256, 256, 48], console: [640, 320, 64, 160], white: [912, 260, 24, 24], bronzeG: [944, 260, 24, 24] };
  const cuv = ([x, y, w, h], fu, fv) => [(x + w * fu) / AW, 1 - (y + h * (1 - fv)) / AH];
  // a quad in frame F (u, y, w): u0..u1, y0..y1 at depth w, the whole cell on it
  const tq = (F, u0, u1, y0, y1, w, cell) => {
    const P = [[u0, y0], [u1, y0], [u1, y1], [u0, y1]].map(([u, y]) => new V3(u, y, w).applyMatrix4(F.m).toArray());
    const UV = [cuv(cell, 0, 0), cuv(cell, 1, 0), cuv(cell, 1, 1), cuv(cell, 0, 1)];
    for (const k of [0, 1, 2, 0, 2, 3]) { TX.pos.push(...P[k]); TX.uv.push(...UV[k]); }
  };
  // a step you walk up (the drawn ground under your shoes rises; nothing blocks you): u0..u1, w0..w1 at height h
  const stepUp = (F, u0, u1, w0, w1, h) => { const wc = (w0 + w1) / 2, [ax, az] = F.P(u0 + (w1 - w0) / 2, wc), [bx, bz] = F.P(u1 - (w1 - w0) / 2, wc); raisedStrip(ax, az, bx, bz, (w1 - w0) / 2, h); };
  // any quad given by four frame-local points (u, y, w), counter-clockwise from the front, the whole cell on it
  const tqP = (F, pts, cell) => {
    const P = pts.map(([u, y, w]) => new V3(u, y, w).applyMatrix4(F.m).toArray()), UV = [cuv(cell, 0, 0), cuv(cell, 1, 0), cuv(cell, 1, 1), cuv(cell, 0, 1)];
    for (const k of [0, 1, 2, 0, 2, 3]) { TX.pos.push(...P[k]); TX.uv.push(...UV[k]); }
  };
  // a half-disc window (centre uc, springing y0, radius r, at depth w) with a cell mapped over it (the leaded fanlight)
  const tfan = (F, uc, y0, r, w, cell, n = 16) => {
    const pt = (u, y) => new V3(u, y, w).applyMatrix4(F.m).toArray(), uvp = (u, y) => cuv(cell, (u - uc + r) / (2 * r), (y - y0) / r);
    for (let i = 0; i < n; i++) {
      const a0 = Math.PI * i / n, a1 = Math.PI * (i + 1) / n, q = [[uc, y0], [uc + Math.cos(a0) * r, y0 + Math.sin(a0) * r], [uc + Math.cos(a1) * r, y0 + Math.sin(a1) * r]];
      for (const [u, y] of q) { TX.pos.push(...pt(u, y)); TX.uv.push(...uvp(u, y)); }
    }
  };
  // a solid-colour piece (box or any geometry, in frame F) in a colour cell
  const tg = (F, geo, cell) => {
    const g = (geo.index ? geo.toNonIndexed() : geo).applyMatrix4(F.m), P = g.attributes.position, [u, v] = cuv(cell, 0.5, 0.5);
    for (let i = 0; i < P.count; i++) { TX.pos.push(P.getX(i), P.getY(i), P.getZ(i)); TX.uv.push(u, v); }
  };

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
    const s = L_(F, S), g = L_(F, G), b = L_(F, B), r = (geo) => tg(F, geo, CELL.red);
    g(fbox(3.0, 2.65, 0.04, u, 1.85, -SK + 0.05));
    for (const k of [-1, 1]) { r(fbox(0.13, 2.65, 0.08, u + k * 0.5, 1.85, -SK + 0.1)); r(fbox(0.09, 2.65, 0.08, u + k * 1.455, 1.85, -SK + 0.1)); }   // red-painted frames
    for (const [y, h] of [[1.85, 0.09], [3.7, 0.1], [4.41, 0.09]]) r(fbox(3.0, h, 0.078, u, y, -SK + 0.099));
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
  // (a generator, like the build: it pauses after each bay)
  function* facade(F, cfg = {}) {
    const L = F.L, us = bayCentres(L, cfg.n), holeList = [], gfSpans = [];
    const entIdx = cfg.entrance ? Math.floor(us.length / 2) : -1;
    if (cfg.entrance) us[entIdx] = cfg.entrance;
    const dlist = cfg.doors || [];
    for (const du of dlist) { cornerDoor(F, du); gfSpans.push([du - 1.9, du + 1.9]); }
    for (const [i, u] of us.entries()) {
      if (i === entIdx) continue;
      const porchHit = (cfg.porch && u + 1.6 > cfg.porch[0] && u - 1.6 < cfg.porch[1]) || dlist.some(du => Math.abs(du - u) < 3.4);
      if (!porchHit) { holeList.push({ u, w: 3.0, y0: 1.85, y1: 4.5 }); groundBay(F, u); gfSpans.push([u - 1.65, u + 1.65]); }
      holeList.push({ u, w: WW, y0: W2[0], y1: W2[1] }, { u, w: WW, y0: W3[0], y1: W3[1] });
      upperBay(F, u);
      yield;
    }
    if (cfg.entrance) { const u = cfg.entrance; holeList.push({ u, w: 2 * AR, y0: FL, ys: AS, arch: true }, { u, w: WW, y0: W3[0], y1: W3[1] }); gfSpans.push([u - 4.4, u + 4.4]); }
    if (cfg.porch) gfSpans.push([cfg.porch[0] + 1.2, cfg.porch[1] - 1.2]);
    slab(F, 0, L, FL, BAND0 + 0.05, holeList, B);
    yield;
    rustication(F, gapsBetween(L, gfSpans));
    yield;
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
      // (photos: ornate dark-green bronze candelabra, a big globe on top and four small globes on curled arms)
      const bz = (geo) => tg(F, geo, CELL.bronzeG), wh = (geo) => tg(F, geo, CELL.white);
      bz(fbox(0.46, 0.28, 0.46, ul, 1.37, wl));
      bz(kit.cyl(0.13, 0.21, 0.36, ul, 1.65, wl, 8));
      bz(kit.cyl(0.055, 0.08, 1.5, ul, 2.0, wl, 8));
      for (const yy of [2.55, 3.28]) bz(kit.cyl(0.1, 0.1, 0.07, ul, yy, wl, 8));
      for (let j = 0; j < 4; j++) {
        const a = Math.PI / 4 + j * Math.PI / 2, ca = Math.cos(a), sa = Math.sin(a);
        bz(new THREE.BoxGeometry(0.4, 0.035, 0.035).rotateY(-a).translate(ul + ca * 0.22, 3.18, wl + sa * 0.22));
        bz(kit.cyl(0.02, 0.05, 0.16, ul + ca * 0.42, 3.18, wl + sa * 0.42, 6));
        wh(new THREE.SphereGeometry(0.095, 7, 5).translate(ul + ca * 0.42, 3.43, wl + sa * 0.42));
      }
      bz(kit.cyl(0.13, 0.05, 0.2, ul, 3.55, wl, 8));
      wh(new THREE.SphereGeometry(0.2, 10, 7).scale(1, 1.15, 1).translate(ul, 3.96, wl));
      bz(kit.cyl(0.02, 0.06, 0.14, ul, 4.18, wl, 6));
      { const p = F.P(ul, wl); kit.lamp(p[0], 3.96, p[1], 0.4, 34); for (let j = 0; j < 4; j++) { const a = Math.PI / 4 + j * Math.PI / 2, q = F.P(ul + Math.cos(a) * 0.42, wl + Math.sin(a) * 0.42); kit.lamp(q[0], 3.43, q[1], 0.19, 0); } }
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
      tfan(F, uc, AS, R, zg + 0.02, CELL.fan);                                                // leaded diamond panes
      for (const k of [-0.5, 0.5]) s(fbox(0.08, R * 0.8, 0.06, uc + k * R * 0.6, AS, zg + 0.05));
      s(fbox(2 * R, 0.08, 0.06, uc, AS - 0.04, zg + 0.05));
      // the doors (photos): a copper frame, four glazed leaves (single, double, single) and above them a copper lattice
      // transom in three panels with an oval medallion; the frieze over the lintel has a Greek key
      const DT = 4.2, DH = 3.55, wd = -SK + 0.12;
      for (const [u0, u1] of [[uc - 2.2, uc - 1.12], [uc - 1.0, uc + 1.0], [uc + 1.12, uc + 2.2]]) {
        const dbl = u1 - u0 > 1.5, leaves = dbl ? [[u0, (u0 + u1) / 2], [(u0 + u1) / 2, u1]] : [[u0, u1]];
        for (const [a2, b2] of leaves) {
          g(fbox(b2 - a2 - 0.2, DH - FL - 0.6, 0.03, (a2 + b2) / 2, FL + 0.4, wd - 0.02));   // (down behind the bottom rail)
          tg(F, fbox(0.1, DH - FL, 0.07, a2 + 0.05, FL, wd), CELL.copper); tg(F, fbox(0.1, DH - FL, 0.07, b2 - 0.05, FL, wd), CELL.copper);
          tg(F, fbox(b2 - a2 - 0.2, 0.42, 0.07, (a2 + b2) / 2, FL, wd), CELL.copper);
          tg(F, fbox(b2 - a2 - 0.2, 0.22, 0.07, (a2 + b2) / 2, DH - 0.22, wd), CELL.copper);
          tg(F, fbox(0.03, 0.42, 0.05, b2 - (b2 > uc ? b2 - a2 - 0.16 : 0.16), FL + 0.95, wd + 0.06), CELL.oakD);    // pull
        }
      }
      for (const u of [uc - 2.18, uc - 1.06, uc + 1.06, uc + 2.18]) tg(F, fbox(0.12, DT - FL, 0.1, u, FL, wd - 0.01), CELL.copper);
      tg(F, fbox(2 * R, 0.12, 0.1, uc, DH, wd - 0.01), CELL.copper);
      tg(F, fbox(2 * R, 0.12, 0.1, uc, DT - 0.12, wd - 0.01), CELL.copper);
      for (const [u0, u1] of [[uc - 2.12, uc - 1.12], [uc - 1.0, uc + 1.0], [uc + 1.12, uc + 2.12]]) tq(F, u0, u1, DH + 0.12, DT - 0.12, wd + 0.035, CELL.lattice);
      tq(F, uc - 0.26, uc + 0.26, DH - 0.18, DH + 0.46, wd + 0.075, CELL.medal);
      // the lintel's face and the Greek-key frieze between it and the fanlight
      s(fbox(2 * R, AS - 4.7, 0.22, uc, 4.7, -SK + 0.11));
      tq(F, uc - R, uc + R, 4.95, 5.35, -SK + 0.225, CELL.key);
      tq(F, uc - R, uc + R, 4.3, 4.6, 0.154, CELL.key);
    }
    // steps: the top landing and six granite risers of 0.19 between the cheek pedestals, walked up to the doors (the
    // drawn ground rises step by step: raised strips, no colliders)
    const NST = 6, RISE = FL / NST, RUN = 0.35, W0 = 0.6;
    for (let k = 0; k < NST; k++) {
      const h = FL - k * RISE, wf = W0 + k * RUN;
      s(kit.box(5.6, h, wf + 0.3, uc, 0, (wf - 0.3) / 2));
      stepUp(F, uc - 2.8, uc + 2.8, k ? wf - RUN : -0.3, wf, h);
    }
    // the incised name in the frieze, the cartouche dates (as photographed)
    tq(F, uc - 2.3, uc + 2.3, 8.6, 9.0, PJ + 0.345, CELL.name);
    for (const [k, cell] of [[-1, CELL.ad1], [1, CELL.ad2]]) tq(F, uc + k * (PW / 2 - PRW / 2) - 0.3, uc + k * (PW / 2 - PRW / 2) + 0.3, 7.3, 7.9, PJ + 0.245, cell);
    // colliders: brick piers, cheek pedestals with the lamp standards
    for (const k of [-1, 1]) {
      const [qx, qz] = F.P(uc + k * (PW / 2 - PRW / 2), PJ / 2); kit.collideBox(qx, qz, PRW, PJ + 0.4, F.ang, 6);
      const [lx, lz] = F.P(uc + k * 3.35, PJ + 0.95); kit.collideBox(lx, lz, 0.95, 1.9, F.ang, 5);
    }
  }

  // ---------------------------------------------------------------- the four corner entrances (photo: a zaruka 2012 view)
  function cornerDoor(F, u, porch = true) {
    const s = L_(F, S), b = L_(F, B), g = L_(F, G), c = (geo, cell) => tg(F, geo, cell);
    const OW = 2.7, OH = 3.45, TH = porch ? 0.36 : 0.15, D = 1.15, wf = 0.16;
    if (porch) {
    // a deep terracotta-lined porch: carved jambs (front and reveals), a carved head with a coffered soffit; above it
    // the brick flat arch, then carved scroll consoles carrying a projecting terracotta lintel under the belt course
    const LY = BELT0 - 0.3;
    for (const k of [-1, 1]) {
      const uj = u + k * (OW / 2 + 0.18);
      s(fbox(0.36, OH, D, uj, 0, D / 2));
      tq(F, uj - 0.15, uj + 0.15, 0.25, OH - 0.05, D + 0.004, CELL.carve);
      const ur = u + k * (OW / 2 + 0.002), w0 = wf + 0.12, w1 = D - 0.05;
      tqP(F, k > 0 ? [[ur, 0.3, w0], [ur, 0.3, w1], [ur, OH - 0.08, w1], [ur, OH - 0.08, w0]] : [[ur, 0.3, w1], [ur, 0.3, w0], [ur, OH - 0.08, w0], [ur, OH - 0.08, w1]], CELL.carve);
    }
    s(fbox(OW + 0.72, 0.4, D, u, OH, D / 2));
    tq(F, u - OW / 2 - 0.3, u + OW / 2 + 0.3, OH + 0.12, OH + 0.34, D + 0.004, CELL.egg);
    tqP(F, [[u - OW / 2, OH - 0.004, wf + 0.1], [u + OW / 2, OH - 0.004, wf + 0.1], [u + OW / 2, OH - 0.004, D], [u - OW / 2, OH - 0.004, D]], CELL.egg);
    b(fbox(OW + 0.72, LY - OH - 0.4, 0.08, u, OH + 0.4, 0.04));
    s(fbox(OW + 2.1, 0.26, 0.62, u, LY, 0.31));
    tq(F, u - OW / 2 - 1.0, u + OW / 2 + 1.0, LY + 0.04, LY + 0.22, 0.624, CELL.egg);
    for (const k of [-1, 1]) {
      const uc2 = u + k * (OW / 2 + 0.72);
      s(fbox(0.44, 0.16, 0.56, uc2, LY - 0.16, 0.28));
      s(fbox(0.34, 0.95, 0.42, uc2, LY - 1.11, 0.21));
      s(fbox(0.24, 0.22, 0.26, uc2, LY - 1.33, 0.13));
      tq(F, uc2 - 0.15, uc2 + 0.15, LY - 1.3, LY - 0.18, 0.424, CELL.console);
    }
    // the landing and one step
    s(kit.box(OW + 1.3, TH, D + 0.55, u, 0, (D + 0.55) / 2));
    s(kit.box(OW + 1.3, TH / 2, D + 0.9, u, 0, (D + 0.9) / 2));
    } else { s(kit.box(OW + 0.4, TH, 1.0, u, 0, 0.5)); stepUp(F, u - OW / 2, u + OW / 2, 0, 1.0, TH); }
    // the copper frame with sidelights and transom, the oak double doors, the medallion, the globe lamp
    const yT0 = 2.72, yT1 = 2.96, yH = OH - 0.02;
    for (const x of [-1.33, -0.88, 0.88, 1.33]) c(fbox(0.1, yH - TH, 0.09, u + x, TH, wf), CELL.copper);
    for (const x of [-0.88, 0.88]) c(fbox(0.08, yH - yT1, 0.09, u + x * 0.0 + x, yT1, wf), CELL.copper);
    c(fbox(2.76, yT1 - yT0, 0.1, u, yT0, wf + 0.005), CELL.copper);
    c(fbox(2.76, 0.1, 0.1, u, yH - 0.1, wf), CELL.copper);
    tq(F, u - 1.3, u + 1.3, yT0 + 0.05, yT1 - 0.05, wf + 0.056, CELL.key);
    tq(F, u - 0.17, u + 0.17, yT0 - 0.08, yT1 + 0.12, wf + 0.07, CELL.medal);
    for (const k of [-1, 1]) {
      c(fbox(0.36, 0.5, 0.06, u + k * 1.105, TH, wf), CELL.copper);
      g(fbox(0.36, yT0 - TH - 0.55, 0.03, u + k * 1.105, TH + 0.52, wf - 0.01));
      g(fbox(0.86, yH - yT1 - 0.1, 0.03, u + k * 0.44 * 0 + k * 0.44, yT1, wf - 0.01));
      c(fbox(0.82, yT0 - TH, 0.06, u + k * 0.43, TH, wf - 0.005), k < 0 ? CELL.oak : CELL.oakD);
      g(fbox(0.56, 1.45, 0.02, u + k * 0.43, TH + 0.85, wf + 0.03));
    }
    g(fbox(0.36 * 2 + 0.0, yH - yT1 - 0.1, 0.03, u, yT1, wf - 0.012));
    for (const k of [-1, 1]) g(fbox(0.36, yH - yT1 - 0.1, 0.03, u + k * 1.105, yT1, wf - 0.01));
    if (!porch) { c(fbox(OW + 0.1, 0.14, 0.12, u, OH - 0.04, wf), CELL.copper); for (const k of [-1, 1]) c(fbox(0.14, OH - TH, 0.12, u + k * (OW / 2), TH, wf), CELL.copper); return; }
    tg(F, new THREE.SphereGeometry(0.16, 9, 6).translate(u, OH - 0.42, D * 0.5), CELL.white);         // the white globe pendant
    { const p = F.P(u, D * 0.5); kit.lamp(p[0], OH - 0.42, p[1], 0.32, 20); }
    tg(F, kit.cyl(0.05, 0.03, 0.06, u, OH - 0.27, D * 0.5, 6), CELL.bronzeG);
    tg(F, kit.cyl(0.012, 0.012, 0.22, u, OH - 0.22, D * 0.5, 4), CELL.bronzeG);
    // colliders: the jambs (the landing and the step are walked up)
    for (const k of [-1, 1]) { const [x, z] = F.P(u + k * (OW / 2 + 0.18), D / 2); kit.collideBox(x, z, 0.36, D, F.ang, 3.6); }
    stepUp(F, u - OW / 2 - 0.65, u + OW / 2 + 0.65, D + 0.55, D + 0.9, TH / 2);
    stepUp(F, u - OW / 2 - 0.65, u + OW / 2 + 0.65, 0, D + 0.55, TH);
  }

  // ---------------------------------------------------------------- west carriage porch (Wright Street)
  function porch(F, uc) {
    const b = L_(F, B), s = L_(F, S);
    const PW = 9.4, PD = 5.2, T = 0.6, H = 5.4;
    const u0 = uc - PW / 2, u1 = uc + PW / 2;
    // front (outward) arcade wall
    // one outline open at the bottom (pier, arch, pier), its feet just below the ground: no face lies on the drive
    const Y0 = -0.05, arched = (sh, a, b, c, r, yS) => { sh.moveTo(a, Y0); sh.lineTo(c - r, Y0); sh.lineTo(c - r, yS); sh.absarc(c, yS, r, Math.PI, 0, true); sh.lineTo(c + r, Y0); sh.lineTo(b, Y0); sh.lineTo(b, H); sh.lineTo(a, H); sh.lineTo(a, Y0); return sh; };
    const sh = arched(new THREE.Shape(), u0, u1, uc, 2.1, 2.9);
    const fg = new THREE.ExtrudeGeometry(sh, { depth: T, bevelEnabled: false, curveSegments: 10 }); fg.translate(0, 0, PD - T); b(fg);
    // side walls with the drive-through arches
    for (const uSide of [u0 + T, u1]) {
      const ss = arched(new THREE.Shape(), 0, PD, PD / 2 - 0.1, 1.65, 2.8);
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
  // the corner doors (2-5): on the outer edge they sit on, by their distance along it
  const cornerAt = (F) => DOORS.slice(2).map(([x, z]) => { const u = F.U(x, z), [px, pz] = F.P(u, 0); return Math.hypot(px - x, pz - z) < 1.5 && u > 1.6 && u < F.L - 1.6 ? u : null; }).filter(u => u !== null);
  yield;
  for (let i = 0; i < n; i++) {
    const a = outer[i], b = outer[(i + 1) % n];
    const F = frameOf(a, b);
    if (F.L < 3) { slab(F, 0, F.L, FL, BAND0 + 0.05, [], B); continue; }
    const isEast = (a === NE && b === SE) || (a === SE && b === NE);
    const isCorner = (pt) => [...corners].some(c => Math.hypot(c[0] - pt[0], c[1] - pt[1]) < 0.05);
    const cfgCorners = [isCorner(F.P(0, 0)), isCorner(F.P(F.L, 0))];
    if (isEast) {
      yield* facade(F, { n: 11, entrance: ENT_U, corners: cfgCorners, doors: cornerAt(F) });
      entrance(F, ENT_U);
    } else if (F.L > 30 && Math.abs(a[0] - b[0]) < 3) {
      // west middle segment: carriage porch on the drive at its centre
      const pu = Math.max(5, Math.min(F.L - 5, F.U(DOORS[1][0], DOORS[1][1])));   // over the west door (door 1)
      yield* facade(F, { porch: [pu - 4.7, pu + 4.7], corners: cfgCorners, doors: cornerAt(F) });
      porch(F, pu);
      cornerDoor(F, pu, false);                                                               // the west doors
    } else {
      yield* facade(F, { n: F.L > 50 ? 10 : undefined, corners: cfgCorners, doors: cornerAt(F) });
    }
    yield;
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
  yield;
  group.add(yield* kit.mergeSteps(B, brick), yield* kit.mergeSteps(S, terra), yield* kit.mergeSteps(G, glass), yield* kit.mergeSteps(M, copper));
  yield;
  // the atlas: lettering cut in cream terracotta (a shadowed cut with a lit lower lip), the copper lattice, colours
  const cv = typeof document !== 'undefined' ? document.createElement('canvas') : null;
  if (cv && TX.pos.length) {
    cv.width = AW; cv.height = AH; const g2 = cv.getContext('2d');
    const serif = (px) => `500 ${px}px "Trajan Pro", Optima, "Hoefler Text", Georgia, "Times New Roman", serif`;
    const cut = (txt, x, y, w, px, spacing) => {
      g2.font = serif(px); g2.textBaseline = 'middle';
      const ws = [...txt].map(ch => g2.measureText(ch).width), tw = ws.reduce((p, q) => p + q, 0), sp = spacing ?? (w - tw) / Math.max(1, txt.length - 1);
      let xx = x + (w - tw - sp * (txt.length - 1)) / 2;
      [...txt].forEach((ch, i) => { g2.fillStyle = 'rgba(246,240,226,0.95)'; g2.fillText(ch, xx + 1.5, y + 2.5); g2.fillStyle = 'rgba(112,104,90,0.97)'; g2.fillText(ch, xx, y); xx += ws[i] + sp; });
    };
    { const [x, y, w, h] = CELL.name; cut('LINCOLN · HALL', x + 24, y + h / 2, w - 48, 68); }
    for (const [cell, yr] of [[CELL.ad1, '1809'], [CELL.ad2, '1865']]) { const [x, y, w, h] = cell; cut('AD', x + 30, y + h * 0.33, w - 60, 34); cut(yr, x + 14, y + h * 0.66, w - 28, 36); }
    { const [x, y, w, h] = CELL.lattice; g2.save(); g2.beginPath(); g2.rect(x, y, w, h); g2.clip(); g2.fillStyle = '#15191b'; g2.fillRect(x, y, w, h); g2.strokeStyle = '#c4927c'; g2.lineWidth = 3; for (let k = -h; k < w; k += 16) { g2.beginPath(); g2.moveTo(x + k, y); g2.lineTo(x + k + h, y + h); g2.moveTo(x + k + h, y); g2.lineTo(x + k, y + h); g2.stroke(); } g2.lineWidth = 6; g2.strokeRect(x + 3, y + 3, w - 6, h - 6); g2.restore(); }
    { const [x, y, w, h] = CELL.key; g2.fillStyle = '#ded6c3'; g2.fillRect(x, y, w, h); g2.strokeStyle = '#8f8676'; g2.lineWidth = 3; for (let k = 0; k < w; k += 24) { g2.beginPath(); g2.moveTo(x + k, y + h - 6); g2.lineTo(x + k, y + 6); g2.lineTo(x + k + 16, y + 6); g2.lineTo(x + k + 16, y + h - 12); g2.lineTo(x + k + 8, y + h - 12); g2.lineTo(x + k + 8, y + 13); g2.stroke(); } }
    for (const [cell, col] of [[CELL.copper, '#c4927c'], [CELL.oak, '#9a6a3c'], [CELL.oakD, '#5e3c24'], [CELL.red, '#74382c']]) { g2.fillStyle = col; g2.fillRect(...cell); }
    { const [x, y, w, h] = CELL.medal; g2.fillStyle = '#c4927c'; g2.beginPath(); g2.ellipse(x + w / 2, y + h / 2, w / 2 - 2, h / 2 - 2, 0, 0, Math.PI * 2); g2.fill(); g2.fillStyle = '#9c6a57'; g2.beginPath(); g2.ellipse(x + w / 2, y + h / 2, w / 2 - 10, h / 2 - 12, 0, 0, Math.PI * 2); g2.fill(); g2.fillStyle = '#d8ab96'; g2.beginPath(); g2.ellipse(x + w / 2 - 3, y + h / 2 - 4, w / 4, h / 4, 0, 0, Math.PI * 2); g2.fill(); }
    { // the fanlight: dark panes in a diamond lattice of light leading
      const [x, y, w, h] = CELL.fan; const gr = g2.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, '#2a3539'); gr.addColorStop(1, '#161d21'); g2.fillStyle = gr; g2.fillRect(x, y, w, h);
      g2.save(); g2.beginPath(); g2.rect(x, y, w, h); g2.clip(); g2.strokeStyle = '#a9b1b3'; g2.lineWidth = 2.5;
      for (let k = -2 * h; k < w + 2 * h; k += 44) { g2.beginPath(); g2.moveTo(x + k, y + h); g2.lineTo(x + k + h * 0.62, y); g2.moveTo(x + k, y + h); g2.lineTo(x + k - h * 0.62, y); g2.stroke(); }
      g2.restore();
    }
    { // carved terracotta: a leaf scroll running up a strip, fillets either side
      const [x, y, w, h] = CELL.carve; g2.fillStyle = '#e4dcc8'; g2.fillRect(x, y, w, h); g2.fillStyle = '#c9bea4'; g2.fillRect(x + 6, y, 4, h); g2.fillRect(x + w - 10, y, 4, h);
      g2.strokeStyle = '#a99c80'; g2.lineWidth = 4; for (let k = 0; k < h; k += 48) { g2.beginPath(); g2.moveTo(x + w / 2, y + k); g2.bezierCurveTo(x + w - 18, y + k + 12, x + w - 18, y + k + 36, x + w / 2, y + k + 48); g2.stroke(); g2.beginPath(); g2.arc(x + 28, y + k + 24, 9, 0, Math.PI * 2); g2.stroke(); }
      g2.strokeStyle = '#f6f0e2'; g2.lineWidth = 2; for (let k = 0; k < h; k += 48) { g2.beginPath(); g2.arc(x + 27, y + k + 22, 9, Math.PI, Math.PI * 1.6); g2.stroke(); }
    }
    { // egg and dart
      const [x, y, w, h] = CELL.egg; g2.fillStyle = '#ddd4bf'; g2.fillRect(x, y, w, h); g2.fillStyle = '#b4a888'; g2.fillRect(x, y, w, 5); g2.fillRect(x, y + h - 5, w, 5);
      for (let k = 0; k < w; k += 24) { g2.fillStyle = '#a99c80'; g2.beginPath(); g2.ellipse(x + k + 12, y + h / 2, 8, 14, 0, 0, Math.PI * 2); g2.fill(); g2.fillStyle = '#efe8d8'; g2.beginPath(); g2.ellipse(x + k + 12, y + h / 2 - 1, 6, 11, 0, 0, Math.PI * 2); g2.fill(); g2.fillStyle = '#9a8d72'; g2.fillRect(x + k, y + 10, 2, h - 20); }
    }
    { // the console's face: a volute at the top, acanthus down the front, a small scroll at the foot
      const [x, y, w, h] = CELL.console; g2.fillStyle = '#e2d9c4'; g2.fillRect(x, y, w, h); g2.strokeStyle = '#a3967a'; g2.lineWidth = 4;
      for (const [cy, r] of [[y + 22, 16], [y + h - 18, 10]]) { g2.beginPath(); for (let t = 0; t < 12; t += 0.2) { const rr = r * (1 - t / 13); g2.lineTo(x + w / 2 + Math.cos(t) * rr, cy + Math.sin(t) * rr); } g2.stroke(); }
      g2.fillStyle = '#c3b799'; for (let k = 0; k < 4; k++) { g2.beginPath(); g2.ellipse(x + w / 2, y + 56 + k * 20, 16 - k * 2, 9, 0, 0, Math.PI); g2.fill(); }
    }
    for (const [cell, col] of [[CELL.white, '#fbf8f1'], [CELL.bronzeG, '#2e4a3d']]) { g2.fillStyle = col; g2.fillRect(...cell); }
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(TX.pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(TX.uv, 2)); geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, fogify(new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6, metalness: 0.15, alphaTest: 0.4 })));
    mesh.castShadow = false; mesh.receiveShadow = true; group.add(mesh);
  }

  // the journal's "rub Lincoln's nose" target sits at the east door (the nose itself is inside: walk in through a door)
  const [ix, iz] = east.P(ENT_U, 0.4);
  return { object: group, interact: [{ id: 'lincoln', x: ix, z: iz, r: 0, label: "Enter Lincoln Hall and rub Lincoln's nose" }] };
}
