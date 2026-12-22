// Illinois Street Residence Halls (ISR), Urbana: Richardson, Severns, Scheeler & Associates, completed 1964, with the
// dining centre renovated and extended by Booth Hansen (opened 2020-21). Modelled from photos (Wikimedia Commons,
// University Housing, the UI Archives virtual tour, Booth Hansen) and a satellite view:
//  - Wardall Hall, the 12-storey tower on Illinois Street: long north and south fronts of precast concrete in a
//    rhythm of double slot-window units (three deep fins, a sill shelf every floor) and wide bays of a white-framed
//    2x2 window over a blue-grey spandrel panel; red-brick end walls with an off-centre window band; the fins run down
//    as pilasters past the glazed ground floor; an open arcade on square columns along the courtyard (north) side,
//    with railed balconies; a set-back bronze-metal mechanical penthouse on the roof.
//  - Townsend Hall, 5 storeys, the same precast system around a U open to the dining hall (west), brick ends with a
//    single slot-window column, brick stair towers in the four inside/outside corners, one-storey brick links to the
//    dining building, rooftop units on the east bar, a lawn court with a paved patio.
//  - The Food Service (dining) building: the Green Street front is a deep flat white roof on tall square pale
//    columns over a two-storey gridded glass wall, a two-storey recessed entrance between pale panel walls, a panel-
//    clad north-west corner block with tall slot windows and a lower panel-clad west wing; a glass curtain wall on the
//    courtyard between it and Wardall (pavers, angular white seat walls, young trees, terraced planters at the west
//    end); a green roof with sedum trays and skylights. On Illinois Street the 1964 lobby between the two halls with
//    its long white flat canopy on square columns, concrete planter bowls and benches.
//  - The "A/C Center" (OSM) is the Student-Staff Air Conditioning Center (F&S building 0180, 1109 W Green St), the
//    chiller plant behind the Goodwin-Green apartments. No ground photo was found: a plain 1960s red-brick plant box with
//    a white membrane roof and three dark rooftop cooling units on its south edge (from the satellite view), louvres,
//    a roll-up service door and steel doors toward the parking aisle are inferred.
// Bike racks and the repair stand south of Wardall and north-west of the dining hall follow OSM.
// Local frame: x east, z south, origin (470, -280); the complex is turned ~0.6 deg, so the group is rotated.
import { drawDoor } from './door-kit.js';
export const meta = { name: 'Illinois Street Residence Halls', osm: ['w899305028', 'w899305030', 'w899305029', 'w138520021'] };

export function build(kit) {
  const { THREE } = kit;
  const V3 = THREE.Vector3;
  const PHI = 0.0108, OX = 470, OZ = -280, cP = Math.cos(PHI), sP = Math.sin(PHI);
  const W = (x, z) => [OX + x * cP + z * sP, OZ - x * sP + z * cP];
  const colBox = (x0, x1, z0, z1, h) => { const [cx, cz] = W((x0 + x1) / 2, (z0 + z1) / 2); kit.collideBox(cx, cz, x1 - x0, z1 - z0, -PHI, h); };
  const colPoly = (ring, h) => kit.collidePoly(ring.map(([x, z]) => W(x, z)), h);

  // ---------------------------------------------------------------- colours (vertex-tinted buckets)
  const C = {
    pc: '#c9bea8', pcIn: '#b1a690', panW: '#7f9799', panT: '#7e98ab', white: '#ecebe6', panel: '#d6d0c4', panelD: '#c3bdb1',
    conc: '#bcb7ad', pave: '#b7b1a6', paver: '#9b8277', roofW: '#dddcd6', roofT: '#55585a', roofWd: '#77706a',
    sedum: '#5d7238', sedum2: '#6f7340', seat: '#e2e0da', cope: '#c9c8c2', soil: '#4c4134', step: '#c4beb3',
  };
  const B = { wd: '#6b382e', tw: '#713c31', ac: '#6c4036', link: '#6e3b30' };
  const K = { frame: '#e8eae7', mull: '#b4b8b9', dark: '#2a2d30', rail: '#1c1d1f', bronze: '#5a4f46', bronzeL: '#665a50',
    rtu: '#c3c7c8', louvre: '#8e9294', door: '#3b3f43', bike: '#6c7176', orange: '#e2702c', bollard: '#5d6266', ctw: '#3d4245', rollup: '#a7aaa8' };

  const mk = (vc, col) => ({ g: [], t: {}, vc, col });
  const Bk = mk(true, B.wd), Pc = mk(true, C.pc), Gl = mk(false, '-'), Mt = mk(true, K.frame);
  const add = (M, g) => { if (M.vc) kit.tint(g, M.col); M.g.push(g); return g; };
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const crs = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  function tri(M, a, b, c, hint) {
    const T = M.t[M.col] || (M.t[M.col] = []);
    if (hint && dot(crs(sub(b, a), sub(c, a)), hint) < 0) T.push(...a, ...c, ...b); else T.push(...a, ...b, ...c);
  }
  function quad(M, a, b, c, d, hint) { tri(M, a, b, c, hint); tri(M, a, c, d, hint); }
  const bx = (M, x0, x1, y0, y1, z0, z1) => add(M, kit.box(x1 - x0, y1 - y0, z1 - z0, (x0 + x1) / 2, y0, (z0 + z1) / 2));
  const ext = (M, ring, y0, y1, holes = []) => add(M, kit.extrude(ring, y0, y1, holes));
  const rr = (x0, x1, z0, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
  function beam(M, p, q, a, b, up = [0, 1, 0]) {
    const P = new V3(...p), Q = new V3(...q), L = P.distanceTo(Q);
    const g = new THREE.BoxGeometry(a, b, L);
    g.applyMatrix4(new THREE.Matrix4().lookAt(P, Q, new V3(...up)));
    g.translate((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2); return add(M, g);
  }
  const cyl = (M, r0, r1, h, x, y, z, seg = 10) => add(M, kit.cyl(r0, r1, h, x, y, z, seg));
  const hpave = (M, x0, x1, z0, z1, y) => quad(M, [x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1], [0, 1, 0]);
  const slab = (M, x0, x1, z0, z1, y = 0.08) => bx(M, x0, x1, -0.15, y, z0, z1);      // paving, a little above the ground paths
  // trees and shrubs are placed in world coordinates
  const tree = (x, y, z, h, k) => { const [wx, wz] = W(x, z); kit.tree(wx, y, wz, h, k); };
  const shrub = (x, y, z, h, w, t) => { const [wx, wz] = W(x, z); kit.shrub(wx, y, wz, h, w, t); };

  // A facade plane: origin (px,pz) is its left end seen from outside, (nx,nz) the outward normal, u runs along it.
  // Depth 'dep' is measured inward from the facade line; negative = in front of it.
  function frame(px, pz, nx, nz) {
    const dx = nz, dz = -nx;
    const m = new THREE.Matrix4().makeBasis(new V3(dx, 0, dz), new V3(0, 1, 0), new V3(nx, 0, nz)).setPosition(px, 0, pz);
    return { m, n: [nx, 0, nz], d: [dx, 0, dz], P: (u, y, dep = 0) => [px + dx * u - nx * dep, y, pz + dz * u - nz * dep] };
  }
  function fbx(M, fr, u0, u1, y0, y1, d0, d1) {
    const g = new THREE.BoxGeometry(u1 - u0, y1 - y0, d1 - d0);
    g.translate((u0 + u1) / 2, (y0 + y1) / 2, -(d0 + d1) / 2); g.applyMatrix4(fr.m); return add(M, g);
  }
  const fq = (M, fr, u0, u1, y0, y1, dep) => quad(M, fr.P(u0, y0, dep), fr.P(u1, y0, dep), fr.P(u1, y1, dep), fr.P(u0, y1, dep), fr.n);
  // side quad at u, between depths d0..d1, facing along -u (s = -1) or +u (s = 1)
  const sq = (M, fr, u, y0, y1, d0, d1, s) => quad(M, fr.P(u, y0, d0), fr.P(u, y0, d1), fr.P(u, y1, d1), fr.P(u, y1, d0), [fr.d[0] * s, 0, fr.d[2] * s]);
  const hq = (M, fr, u0, u1, y, d0, d1, dir) => quad(M, fr.P(u0, y, d0), fr.P(u1, y, d0), fr.P(u1, y, d1), fr.P(u0, y, d1), [0, dir, 0]);
  const col = (M, c) => { M.col = c; return M; };

  // ---------------------------------------------------------------- the 1964 precast window system
  const FIN = 0.17, DS = 0.56, DW = 0.44;          // fin width; depth of the slot backs and of the wide-bay panel plane
  const US = 0.95, UD = 1.5, UW = 1.85;            // nominal widths: single slot unit, double slot unit, wide bay
  function fin(fr, f, yb, yt, sL, sR) {
    col(Pc, C.pc); fq(Pc, fr, f, f + FIN, yb, yt, 0);
    if (sL) sq(Pc, fr, f, yb, yt, 0, DS, -1);
    if (sR) sq(Pc, fr, f + FIN, yb, yt, 0, DS, 1);
  }
  // slot window column between two fins: a window per floor on a precast sill shelf, precast back between floors
  function slot(fr, a, b, yb, yt, floors) {
    let y = yb;
    for (const F of floors) {
      const sh = F.s0 - 0.14;
      col(Pc, C.pcIn); if (sh > y + 0.01) fq(Pc, fr, a, b, y, sh, DS);
      col(Pc, C.pc); fq(Pc, fr, a, b, sh, F.s0, 0); hq(Pc, fr, a, b, F.s0, 0, DS, 1); if (sh > yb + 0.01) hq(Pc, fr, a, b, sh, 0, DS, -1);
      fq(Gl, fr, a, b, F.s0, F.s1, DS);
      col(Mt, K.frame); fq(Mt, fr, a, b, F.s1 - 0.06, F.s1, DS - 0.04); fq(Mt, fr, a, b, (F.s0 + F.s1) / 2 + 0.25, (F.s0 + F.s1) / 2 + 0.31, DS - 0.04);
      y = F.s1;
    }
    col(Pc, C.pcIn); if (yt > y + 0.01) fq(Pc, fr, a, b, y, yt, DS);
  }
  // wide bay: white-framed 2x2 window over a spandrel panel each floor
  function wide(fr, a, b, yb, yt, floors, pan, door = false) {
    let y = yb; const t = 0.065, dF = DW - 0.06;
    floors.forEach((F, i) => {
      const g0 = door && i === 0 ? 0.02 : F.g0;
      col(Pc, pan); if (g0 > y + 0.01) fq(Pc, fr, a, b, y, g0, DW);
      fq(Gl, fr, a, b, g0, F.g1, DW);
      const M = col(Mt, door && i === 0 ? K.dark : K.frame), um = (a + b) / 2, yt2 = door && i === 0 ? g0 + 2.4 : g0 + (F.g1 - g0) * 0.5;
      fq(M, fr, a, a + t, g0, F.g1, dF); fq(M, fr, b - t, b, g0, F.g1, dF); fq(M, fr, a, b, g0, g0 + t, dF); fq(M, fr, a, b, F.g1 - t, F.g1, dF);
      fq(M, fr, um - 0.035, um + 0.035, g0, F.g1, dF); fq(M, fr, a, b, yt2 - 0.035, yt2 + 0.035, dF);
      y = F.g1;
    });
    col(Pc, pan); if (yt > y + 0.01) fq(Pc, fr, a, b, y, yt, DW);
  }
  // a band of units between u0 and u1: 'S' = single, wide, double, wide, ..., single; 'D' = double, wide, ..., double
  function band(fr, u0, u1, o) {
    const { start = 'S', yb = 0, yt, floors, pan, c0 = false, c1 = false, doors = [] } = o;
    const seq = [], L = u1 - u0;
    if (start === 'S') {
      const n = Math.max(1, Math.round((L - 2 * US + UD) / (UW + UD)));
      seq.push('S'); for (let i = 0; i < n; i++) { seq.push('W'); if (i < n - 1) seq.push('D'); } seq.push('S');
    } else if (start === '1') seq.push('S');
    else {
      const n = Math.max(1, Math.round((L + UW) / (UD + UW)));
      for (let i = 0; i < n; i++) { seq.push('D'); if (i < n - 1) seq.push('W'); }
    }
    const wOf = (t) => (t === 'S' ? US : t === 'D' ? UD : UW);
    const k = L / seq.reduce((s, t) => s + wOf(t), 0);
    let u = u0, wi = 0; const out = [];
    seq.forEach((t, i) => {
      const a = u, b = u + wOf(t) * k; u = b; out.push({ t, a, b });
      if (t === 'W') { wide(fr, a, b, yb, yt, floors, pan, doors.includes(wi)); wi++; }
      else {
        const fins = t === 'S' ? [a, b - FIN] : [a, (a + b) / 2 - FIN / 2, b - FIN];
        fins.forEach((f, j) => fin(fr, f, yb, yt, !(i === 0 && j === 0 && c0), !(i === seq.length - 1 && j === fins.length - 1 && c1)));
        for (let j = 0; j < fins.length - 1; j++) slot(fr, fins[j] + FIN, fins[j + 1], yb, yt, floors);
      }
    });
    return out;
  }
  const brick = (fr, u0, u1, y0, y1, c, dep = 0) => { col(Bk, c); fq(Bk, fr, u0, u1, y0, y1, dep); };
  // coping ring round a flat roof (outline ring in local metres), and the membrane just below its top
  function roofRing(ring, y, out, inn, roofCol, copeCol = C.cope, h = 0.42) {
    col(Pc, roofCol); ext(Pc, kit.offset(ring, -0.2), y - 0.3, y + 0.12);
    col(Pc, copeCol); ext(Pc, kit.offset(ring, out), y, y + h, [kit.offset(ring, -inn)]);
  }

  // ================================================================ WARDALL HALL (12 storeys)
  const WX0 = -27.07, WX1 = 12.93, WZ0 = 33.48, WZ1 = 53.52, WYT = 36.1;
  const FLW = [{ g0: 0.4, g1: 3.55, s0: 0.4, s1: 3.55 }];
  for (let i = 1; i <= 11; i++) { const y = 4.2 + (i - 1) * 2.9; FLW.push({ g0: y + 0.95, g1: y + 2.6, s0: y + 0.5, s1: y + 2.65 }); }
  {
    // south front (Illinois Street); doors where the walks meet it
    const S = frame(WX0, WZ1, 0, 1);
    const us = band(S, 0, WX1 - WX0, { yb: 0, yt: WYT, floors: FLW, pan: C.panW, c0: true, c1: true, doors: [3, 7] });
    // north front (courtyard): open arcade on square columns, glazed wall behind; balconies with railings
    const N = frame(WX1, WZ0, 0, -1), AR = 2.4;
    const un = band(N, 0, WX1 - WX0, { yb: 4.2, yt: WYT, floors: FLW.slice(1), pan: C.panW, c0: true, c1: true });
    col(Pc, C.pcIn); hq(Pc, N, 0, WX1 - WX0, 4.2, 0, AR, -1);
    col(Pc, C.pc); fq(Pc, N, 0, WX1 - WX0, 3.85, 4.2, 0);
    fq(Gl, N, 0, WX1 - WX0, 0, 3.85, AR);
    col(Mt, K.dark);
    for (let u = 0.9; u < WX1 - WX0; u += 1.67) fq(Mt, N, u - 0.04, u + 0.04, 0, 3.85, AR - 0.05);
    fq(Mt, N, 0, WX1 - WX0, 2.55, 2.62, AR - 0.05); fq(Mt, N, 0, WX1 - WX0, 0, 0.12, AR - 0.05);
    col(Pc, C.conc); slab(Pc, WX0, WX1, WZ0, WZ0 + AR);
    for (const q of un) if (q.t !== 'W') {
      const c = (q.a + q.b) / 2; col(Pc, C.pc); fbx(Pc, N, c - 0.36, c + 0.36, 0, 4.2, 0.08, 0.8);
      const [x, z] = [WX1 - c, WZ0 + 0.44]; colBox(x - 0.36, x + 0.36, z - 0.36, z + 0.36, 4);
    }
    // railed balconies on the second and third floors toward the east end
    col(Mt, K.rail);
    for (const q of un.filter(q => q.t === 'W').slice(1, 4)) for (const F of [FLW[1], FLW[2]]) {
      const y0 = F.g0 - 0.95, a = q.a + 0.05, b = q.b - 0.05;
      fbx(Mt, N, a, b, y0 + 1.02, y0 + 1.07, -0.12, -0.06);
      fbx(Mt, N, a, b, y0 + 0.1, y0 + 0.14, -0.12, -0.06);
      for (let u = a + 0.12; u < b; u += 0.13) fbx(Mt, N, u - 0.012, u + 0.012, y0 + 0.1, y0 + 1.04, -0.1, -0.08);
    }
    // end walls: brick with an off-centre band of windows
    const E = frame(WX1, WZ1, 1, 0), Wf = frame(WX0, WZ0, -1, 0), D = WZ1 - WZ0;
    brick(E, 0, 5.0, 0, WYT, B.wd); band(E, 5.0, 13.2, { start: 'D', yb: 0, yt: WYT, floors: FLW, pan: C.panW }); brick(E, 13.2, D, 0, WYT, B.wd);
    brick(Wf, 0, D - 13.2, 0, WYT, B.wd); band(Wf, D - 13.2, D - 5.0, { start: 'D', yb: 0, yt: WYT, floors: FLW, pan: C.panW }); brick(Wf, D - 5.0, D, 0, WYT, B.wd);
    roofRing(rr(WX0, WX1, WZ0, WZ1), WYT, 0.08, 0.6, C.roofWd);
    // mechanical penthouse: ribbed bronze metal panels, louvres, a flat cap
    const px0 = -19.5, px1 = 6.5, pz0 = 38.2, pz1 = 47.8, py0 = WYT + 0.1, py1 = 39.35;
    col(Mt, K.bronze); bx(Mt, px0, px1, py0, py1, pz0, pz1);
    col(Mt, K.bronzeL); bx(Mt, px0 - 0.12, px1 + 0.12, py1 - 0.3, py1, pz0 - 0.12, pz1 + 0.12);
    col(Mt, K.bronze);
    for (let x = px0 + 0.45; x < px1; x += 0.9) for (const z of [pz0, pz1]) {
      const s = z === pz0 ? -1 : 1, z0 = z + s * 0.001, z1 = z + s * 0.07;
      quad(Mt, [x - 0.05, py0, z1], [x + 0.05, py0, z1], [x + 0.05, py1 - 0.3, z1], [x - 0.05, py1 - 0.3, z1], [0, 0, s]);
      quad(Mt, [x - 0.05, py0, z0], [x - 0.05, py0, z1], [x - 0.05, py1 - 0.3, z1], [x - 0.05, py1 - 0.3, z0], [-1, 0, 0]);
      quad(Mt, [x + 0.05, py0, z0], [x + 0.05, py0, z1], [x + 0.05, py1 - 0.3, z1], [x + 0.05, py1 - 0.3, z0], [1, 0, 0]);
    }
    col(Mt, K.louvre);
    for (const [x, z, s] of [[px0 + 4, pz1, 1], [px1 - 6, pz1, 1], [px0 + 9, pz0, -1]]) for (let i = 0; i < 6; i++) bx(Mt, x - 1.3, x + 1.3, py0 + 0.7 + i * 0.28, py0 + 0.8 + i * 0.28, z - (s < 0 ? 0.14 : 0), z + (s > 0 ? 0.14 : 0));
    col(Mt, K.rtu); bx(Mt, 8.5, 11.2, WYT + 0.1, WYT + 1.0, 49.5, 51.5); bx(Mt, -25, -23.4, WYT + 0.1, WYT + 0.9, 36, 37.4);
    // collision: tower walls, arcade glass line on the north
    colBox(WX0, WX1, WZ0 + AR, WZ1, 40);
    colBox(WX0, WX0 + 0.4, WZ0, WZ0 + AR, 40); colBox(WX1 - 0.4, WX1, WZ0, WZ0 + AR, 40);
    // entrance landings, a ramp and handrails on the south walks
    for (const q of us.filter(q => q.t === 'W').filter((q, i) => i === 3 || i === 7)) {
      const xc = WX0 + (q.a + q.b) / 2;
      col(Pc, C.conc); bx(Pc, xc - 1.6, xc + 1.6, -0.2, 0.08, WZ1, WZ1 + 1.8);
    }
    col(Pc, C.conc); bx(Pc, -26.5, -17.5, -0.2, 0.07, WZ1 + 0.05, WZ1 + 1.6);
    col(Mt, K.rail);
    for (const z of [WZ1 + 0.12, WZ1 + 1.5]) {
      beam(Mt, [-26.3, 0.95, z], [-17.8, 0.95, z], 0.05, 0.05);
      for (let x = -26.3; x <= -17.7; x += 2.12) bx(Mt, x - 0.025, x + 0.025, 0, 0.95, z - 0.025, z + 0.025);
    }
  }

  // ================================================================ TOWNSEND HALL (5 storeys, a U open to the west)
  const TYT = 15.8, FLT = [];
  for (let i = 0; i < 5; i++) { const y = i * 3.1; FLT.push({ g0: y + 0.95, g1: y + 2.72, s0: y + 0.55, s1: y + 2.8 }); }
  const tb = { yb: 0, yt: TYT, floors: FLT, pan: C.panT };
  {
    const TX0 = 40.55, TXE = 93.25, NZ0 = -32.68, NZ1 = -21.68, SZ0 = 30.87, SZ1 = 42.58, BXI = 80.05, BXC = 81.35;
    // north wing
    { const F = frame(TXE, NZ0, 0, -1), L = TXE - TX0; brick(F, 0, 2.6, 0, TYT, B.tw); band(F, 2.6, L, { ...tb, c1: true, doors: [9] }); }
    { const F = frame(TX0, NZ1, 0, 1), L = BXC - TX0; band(F, 0, L - 2.65, { ...tb, c0: true, doors: [5] }); brick(F, L - 2.65, L, 0, TYT, B.tw); }
    // south wing
    { const F = frame(TX0, SZ1, 0, 1), L = TXE - TX0; band(F, 0, L - 2.6, { ...tb, c0: true }); brick(F, L - 2.6, L, 0, TYT, B.tw); }
    { const F = frame(BXC, SZ0, 0, -1), L = BXC - TX0; brick(F, 0, 2.65, 0, TYT, B.tw); band(F, 2.65, L, { ...tb, c1: true, doors: [6] }); }
    // west ends: brick with a single slot-window column toward the court
    for (const [z0, z1, uc] of [[NZ0, NZ1, NZ1 - NZ0 - 1.9], [SZ0, SZ1, 0.95]]) {
      const F = frame(TX0, z0, -1, 0), L = z1 - z0;
      brick(F, 0, uc, 0, TYT, B.tw); band(F, uc, uc + US, { ...tb, start: '1' }); brick(F, uc + US, L, 0, TYT, B.tw);
    }
    // the bar: inner (court) face, brick stair recesses at the inside corners
    { const F = frame(BXI, -14.83, -1, 0); band(F, 0, 24.28 + 14.83, { ...tb, c0: true, c1: true, doors: [5] }); }
    for (const [z0, z1] of [[NZ1, -14.83], [24.28, SZ0]]) {
      const F = frame(BXC, z0, -1, 0); brick(F, 0, z1 - z0, 0, TYT, B.tw);
      // a narrow stair window strip in the recess
      col(Mt, K.frame); const uc = (z1 - z0) / 2;
      fq(Gl, F, uc - 0.4, uc + 0.4, 1.2, TYT - 1.2, -0.035);
      for (let i = 0; i < 5; i++) fq(Mt, F, uc - 0.45, uc + 0.45, 2.9 + i * 3.1, 3.05 + i * 3.1, -0.05);
    }
    { const F = frame(BXC, -14.83, 0, -1); brick(F, 0, BXC - BXI, 0, TYT, B.tw); }
    { const F = frame(BXI, 24.28, 0, 1); brick(F, 0, BXC - BXI, 0, TYT, B.tw); }
    // east face: wing ends (brick, a slot column), recessed brick stair towers, and the bar's window band
    {
      const F = frame(TXE, SZ1, 1, 0), z2u = (z) => SZ1 - z;
      const segs = [[SZ1, 31.3, 'end'], [31.3, 24.4, 'stair'], [24.4, -14.7, 'band'], [-14.7, -21.5, 'stair'], [-21.5, NZ0, 'end']];
      for (const [za, zb, t] of segs) {
        const a = z2u(za), b = z2u(zb);
        if (t === 'band') band(F, a, b, { ...tb, c0: true, c1: true });
        else if (t === 'end') { const uc = t === 'end' && za === SZ1 ? b - 1.9 : a + 0.95; brick(F, a, uc, 0, TYT, B.tw); band(F, uc, uc + US, { ...tb, start: '1' }); brick(F, uc + US, b, 0, TYT, B.tw); }
        else {
          brick(F, a, b, 0, TYT, B.tw, 1.0); col(Bk, B.tw); sq(Bk, F, a, 0, TYT, 0, 1.0, 1); sq(Bk, F, b, 0, TYT, 0, 1.0, -1);
          const uc = (a + b) / 2; fq(Gl, F, uc - 0.4, uc + 0.4, 1.2, TYT - 1.2, 0.98);
          col(Mt, K.frame); for (let i = 0; i < 5; i++) fq(Mt, F, uc - 0.45, uc + 0.45, 2.9 + i * 3.1, 3.05 + i * 3.1, 0.97);
        }
      }
    }
    // roof: the OSM outline, membrane and coping; rooftop units on the bar
    const fp = kit.footprint('w899305028');
    const toL = ([x, z]) => { const dx = x - OX, dz = z - OZ; return [dx * cP - dz * sP, dx * sP + dz * cP]; };
    const ring = fp.outer.map(toL).filter(([x]) => x > 40.3);            // the wings and bar (links are built separately)
    roofRing(ring, TYT, 0.08, 0.55, C.roofT);
    col(Mt, K.rtu);
    for (const [x0, x1, z0, z1, h] of [[86, 90.5, -13, -8.5, 1.6], [86.5, 89.5, -6, -3.5, 1.1], [86, 90.5, 15.5, 20, 1.6], [86.5, 89.5, 11, 13.5, 1.1], [60, 61.6, -28, -26.6, 0.8], [60, 61.6, 36, 37.4, 0.8]]) {
      bx(Mt, x0, x1, TYT + 0.1, TYT + h, z0, z1);
      col(Mt, K.louvre); bx(Mt, x0 + 0.3, x1 - 0.3, TYT + h, TYT + h + 0.12, z0 + 0.3, z1 - 0.3); col(Mt, K.rtu);
    }
    colPoly(fp.outer.map(toL), 17);
    // one-storey brick links to the dining building, glass doors on their free sides
    for (const [z0, z1] of [[-29.05, -25.1], [34.56, 38.98]]) {
      col(Bk, B.link); bx(Bk, 35.35, TX0 + 0.02, 0, 4.2, z0, z1);
      col(Pc, C.white); bx(Pc, 35.3, TX0 + 0.1, 4.2, 4.65, z0 - 0.08, z1 + 0.08);
      for (const [z, s] of [[z0, -1], [z1, 1]]) {
        const F = s > 0 ? frame(35.35, z, 0, 1) : frame(TX0, z, 0, -1);
        fq(Gl, F, 1.4, 4.0, 0.02, 2.9, -0.035);
        col(Mt, K.dark); for (const u of [1.4, 2.7, 4.0]) fq(Mt, F, u - 0.05, u + 0.05, 0.02, 2.9, -0.04); fq(Mt, F, 1.4, 4.0, 2.4, 2.48, -0.04); fq(Mt, F, 1.35, 4.05, 2.85, 2.95, -0.04);
      }
      col(Pc, C.conc); bx(Pc, 35.4, 47, -0.2, 0.04, z0 < 0 ? z0 - 3 : z1, z0 < 0 ? z0 : z1 + 3);
    }
    // court: paved patio by the dining hall with planters and benches; the rest is lawn
    col(Pc, C.pave); slab(Pc, 35.45, 46.5, -20.5, 29.5);
    for (const [x, z] of [[44.5, -12], [44.5, -1], [44.5, 10], [44.5, 21]]) {
      col(Pc, C.conc); bx(Pc, x - 1.1, x + 1.1, 0, 0.6, z - 1.6, z + 1.6); col(Pc, C.soil); bx(Pc, x - 0.95, x + 0.95, 0.6, 0.64, z - 1.45, z + 1.45);
      shrub(x, 0.6, z - 0.7, 0.8, 1.1); shrub(x, 0.6, z + 0.7, 0.7, 1.0, [0.85, 0.95, 0.85]);
      colBox(x - 1.1, x + 1.1, z - 1.6, z + 1.6, 0.6);
    }
    col(Pc, C.seat); for (const z of [-6.5, 4.5, 15.5]) { bx(Pc, 41.5, 43.3, 0, 0.45, z - 0.25, z + 0.25); colBox(41.5, 43.3, z - 0.25, z + 0.25, 0.45); }
    tree(60, 0, 3, 9, 'maple'); tree(70, 0, 20, 7, 'orn');
    // foundation planting along the south front (as in the photo)
    for (let x = 46; x < 90; x += 6.5) shrub(x, 0, SZ1 + 1.2, 0.9, 1.6);
    shrub(36.5, 0, SZ1 + 1.5, 1.6, 1.4, [0.8, 0.92, 0.82]);
  }

  // ================================================================ DINING (Food Service Building)
  const DX0 = -24.9, DX1 = 35.4, DZN = -56.05, DZS = 19.95, DG = -51.6, RF0 = 9.2, RF1 = 9.9;
  {
    // ---- the flat white roof slab: deep overhang over the Green Street colonnade
    col(Pc, C.white); ext(Pc, rr(DX0 - 0.5, DX1 + 0.5, DZN, DZS + 0.55), RF0, RF1 - 0.06);
    col(Pc, C.cope); for (const [x0, x1, z0, z1] of [[DX0 - 0.55, DX1 + 0.55, DZN - 0.05, DZN + 0.15], [DX0 - 0.55, DX1 + 0.55, DZS + 0.4, DZS + 0.6], [DX0 - 0.55, DX0 - 0.35, DZN, DZS + 0.5], [DX1 + 0.35, DX1 + 0.55, DZN, DZS + 0.5]]) bx(Pc, x0, x1, RF1 - 0.1, RF1 + 0.12, z0, z1);
    // green roof: sedum trays, skylights, a long tapered skylight over the atrium, ducts and units
    for (const [x0, x1, z0, z1, c] of [[-18, -6, -50, -42, C.sedum], [-3, 10, -50, -42, C.sedum2], [14, 30, -50, -40, C.sedum], [-18, -10, -36, -24, C.sedum2], [-6, 8, -36, -26, C.sedum], [16, 30, -34, -20, C.sedum2], [-18, -4, -16, -2, C.sedum], [2, 12, -14, -4, C.sedum2], [18, 30, -12, 2, C.sedum], [-16, -2, 4, 14, C.sedum2], [18, 30, 6, 15, C.sedum]]) {
      col(Pc, c); bx(Pc, x0, x1, RF1 - 0.06, RF1 + 0.1, z0, z1);
    }
    for (const [x, z] of [[-8, -39], [-1, -39], [12, -37], [-8, -20], [10, -22], [14, -6], [-10, 0], [6, 16], [26, -38], [26, -17]]) { col(Mt, K.frame); bx(Mt, x - 0.75, x + 0.75, RF1 - 0.06, RF1 + 0.25, z - 0.75, z + 0.75); bx(Gl, x - 0.6, x + 0.6, RF1 + 0.25, RF1 + 0.32, z - 0.6, z + 0.6); }
    { const x0 = 0, x1 = 10, z0 = -21, z1 = -15.5, y0 = RF1 + 0.1, h = 1.6;      // atrium skylight: a hipped glass lantern
      col(Mt, K.frame); bx(Mt, x0 - 0.2, x1 + 0.2, RF1 - 0.06, y0 + 0.35, z0 - 0.2, z1 + 0.2);
      const yb = y0 + 0.35, yr = yb + h, zm = (z0 + z1) / 2;
      quad(Gl, [x0, yb, z0], [x1, yb, z0], [x1 - 1.5, yr, zm], [x0 + 1.5, yr, zm], [0, 1, -1]);
      quad(Gl, [x0, yb, z1], [x1, yb, z1], [x1 - 1.5, yr, zm], [x0 + 1.5, yr, zm], [0, 1, 1]);
      tri(Gl, [x0, yb, z0], [x0, yb, z1], [x0 + 1.5, yr, zm], [-1, 1, 0]); tri(Gl, [x1, yb, z0], [x1, yb, z1], [x1 - 1.5, yr, zm], [1, 1, 0]);
      col(Mt, K.mull); for (let x = x0 + 1.5; x < x1 - 1.4; x += 1.4) { beam(Mt, [x, yb, z0], [x, yr, zm], 0.06, 0.06); beam(Mt, [x, yb, z1], [x, yr, zm], 0.06, 0.06); }
      beam(Mt, [x0 + 1.5, yr, zm], [x1 - 1.5, yr, zm], 0.1, 0.1); }
    col(Mt, K.rtu);
    for (const [x0, x1, z0, z1, h] of [[31, 34.5, -24, -18, 1.8], [31, 34.5, -8, -3, 1.6], [-23.5, -20, -30, -25, 1.5], [-22, -20, 15, 18, 1.0]]) bx(Mt, x0, x1, RF1, RF1 + h, z0, z1);
    col(Mt, K.louvre); beam(Mt, [32.7, RF1 + 0.5, -18], [32.7, RF1 + 0.5, -8], 0.5, 0.5); beam(Mt, [-21.7, RF1 + 0.45, -25], [-21.7, RF1 + 0.45, 15], 0.4, 0.4);

    // ---- Green Street front: columns, glass wall, recessed entrance, panel pier, NW corner block
    const colsX = [34.8, 23.6, 11.6, 0.0, -11.8];
    const N = frame(DX1, DG, 0, -1), uOf = (x) => DX1 - x;      // u runs west from the NE corner
    col(Pc, C.panel);
    for (const x of colsX) { bx(Pc, x - 0.5, x + 0.5, 0, RF0, -55.7, -54.7); colBox(x - 0.5, x + 0.5, -55.7, -54.7, RF0); }
    // two-storey glass wall: light grey mullions, a dark floor band, a concrete curb
    function glassWall(F, u0, u1, opt = {}) {
      const { h = RF0, band0 = 4.35, band1 = 4.75, pitch = 1.25, curb = 0.3, bandC = C.panel } = opt;
      col(Pc, C.conc); fq(Pc, F, u0, u1, 0, curb, 0.02);
      col(Pc, bandC); fq(Pc, F, u0, u1, band0, band1, 0.02);
      fq(Gl, F, u0, u1, curb, band0, 0.1); fq(Gl, F, u0, u1, band1, h, 0.1);
      col(Mt, K.mull);
      const n = Math.max(1, Math.round((u1 - u0) / pitch));
      for (let i = 0; i <= n; i++) { const u = u0 + (u1 - u0) * i / n, w = i % 3 === 0 ? 0.09 : 0.05; fbx(Mt, F, Math.max(u0, u - w), Math.min(u1, u + w), curb, h, -0.08, 0.1); }
      for (const y of [curb, 2.8, band0, band1, 7.2, h - 0.1]) fq(Mt, F, u0, u1, y - 0.04, y + 0.04, 0.05);
    }
    glassWall(N, 0, uOf(23.4));
    glassWall(N, uOf(11.8), uOf(-21.5));
    // panel pier with a tall glass slot beside the entrance
    col(Pc, C.panel); bx(Pc, 18.6, 23.4, 0, RF0, -51.8, -45.8);
    { const F = frame(23.4, -51.8, 0, -1); fq(Gl, F, 4.0, 4.45, 0.4, 8.6, -0.035); col(Mt, K.mull); fq(Mt, F, 3.95, 4.0, 0.4, 8.6, -0.05); fq(Mt, F, 4.45, 4.5, 0.4, 8.6, -0.05);
      col(Pc, C.panelD); for (const u of [1.3, 2.7]) fq(Pc, F, u - 0.02, u + 0.02, 0, RF0, -0.03); fq(Pc, F, 0, 4.8, 4.5, 4.54, -0.03); }
    // recessed two-storey entrance: gridded glass at the back, panel side walls, doors
    { const F = frame(18.6, -45.8, 0, -1), L = 18.6 - 11.8;
      glassWall(F, 0, L, { pitch: 0.85, bandC: C.panel });
      for (const u of [1.6, 3.4, 5.2]) drawDoor({ w: 1.72, h: 2.5, y0: 0.08, pull: 'bar' }, u, -0.09, (role, a, b, ya, yb, d0, d1) => {   // three pairs of doors, before the grid
        if (role === 'glass') fq(Gl, F, a, b, ya, yb, d0); else { col(Mt, role === 'pull' ? K.mull : K.dark); if (d0 === d1) fq(Mt, F, a, b, ya, yb, d0); else fbx(Mt, F, a, b, ya, yb, d0, d1); }
      });
      col(Pc, C.panel); bx(Pc, 11.6, 11.8, 0, RF0, -51.6, -45.8);
      col(Pc, C.conc); slab(Pc, 11.8, 18.6, -51.6, -45.8); }
    // north-west corner block: pale panels, three tall slot windows on its west face
    col(Pc, C.panel); bx(Pc, DX0, -21.5, 0, RF0, -55.7, -44.6);
    { const F = frame(DX0, -55.7, -1, 0);
      for (const u of [3.0, 5.6, 8.2]) { fq(Gl, F, u - 0.45, u + 0.45, 0.9, 8.5, -0.035); col(Mt, K.mull); fq(Mt, F, u - 0.5, u - 0.45, 0.9, 8.5, -0.05); fq(Mt, F, u + 0.45, u + 0.5, 0.9, 8.5, -0.05); fq(Mt, F, u - 0.5, u + 0.5, 0.85, 0.9, -0.05); fq(Mt, F, u - 0.5, u + 0.5, 8.5, 8.55, -0.05); fq(Mt, F, u - 0.45, u + 0.45, 4.5, 4.56, -0.05); }
      col(Pc, C.panelD); for (const u of [1.5, 4.3, 6.9, 9.6]) fq(Pc, F, u - 0.02, u + 0.02, 0, RF0, -0.03); for (const y of [3.0, 6.1]) fq(Pc, F, 0, 11.1, y - 0.02, y + 0.02, -0.03); }
    { const F = frame(-21.5, -55.7, 0, -1); col(Pc, C.panelD); fq(Pc, F, 1.6, 1.64, 0, RF0, -0.03); fq(Pc, F, 0, 3.4, 4.5, 4.54, -0.03); }
    // walk under the colonnade, a stone bench at the entrance, planting beds with grasses along the street
    col(Pc, C.conc); slab(Pc, DX0, DX1, DZN + 0.3, DG);
    // (the walk under the colonnade and the recess at the doors are open; the outline has them solid)
    kit.reshapeFootprint('w899305029', (r) => { const i = r.findIndex(([x, z]) => x < 450 && z < -330); return i < 0 ? r : [...r.slice(0, i + 1), ...[[-9, -55.9], [-9, DG], [11.6, DG], [11.6, -45.8], [18.6, -45.8], [18.6, DG], [DX1, DG]].map(([x, z]) => W(x, z)), ...r.slice(i + 2)]; });
    col(Pc, C.seat); bx(Pc, 12.0, 15.6, 0, 0.46, -58.3, -57.6); colBox(12, 15.6, -58.3, -57.6, 0.46);
    col(Pc, C.step); for (let i = 0; i < 2; i++) bx(Pc, 15.9, 18.9, -0.2, 0.17 - i * 0.12, -57.0 - i * 0.6, -56.4 - i * 0.6);
    for (const [x0, x1] of [[-21, 10.5], [20.5, 34.5]]) for (let x = x0 + 0.7; x < x1; x += 1.45) {
      shrub(x, 0, -57.6 + ((x * 7) % 1) * 0.6, 0.65 + ((x * 3.1) % 1) * 0.35, 1.2, [1.05, 1.0, 0.8]);
      if (Math.abs(((x * 0.37) % 1) - 0.5) < 0.12) shrub(x + 0.5, 0, -58.6, 1.2, 1.2);
    }
    col(Mt, K.bollard); for (const x of colsX) cyl(Mt, 0.12, 0.14, 0.25, x, 0, -56.4, 8);
    // ramp handrails along the colonnade walk at the west end
    col(Mt, K.rail);
    for (const z of [-54.25, -52.4]) { beam(Mt, [-21, 0.95, z], [-9, 0.95, z], 0.05, 0.05); for (let x = -21; x <= -8.9; x += 2) bx(Mt, x - 0.025, x + 0.025, 0, 0.95, z - 0.025, z + 0.025); }

    // ---- east face (Townsend's lawn): panels with tall windows, glazing in the middle
    { const F = frame(DX1, DZS, 1, 0), uz = (z) => DZS - z;    // u runs north
      col(Pc, C.panel); fq(Pc, F, uz(DZS), uz(14), 0, RF0, 0); fq(Pc, F, uz(-19), uz(-25.1), 0, RF0, 0); fq(Pc, F, uz(-29.05), uz(-51.6), 0, RF0, 0);
      fq(Pc, F, uz(-25.1), uz(-29.05), 4.65, RF0, 0);
      glassWall(F, uz(14), uz(-19), { bandC: C.panelD }); col(Pc, C.panel);
      for (const [a, b] of [[uz(DZS), uz(14)], [uz(-19), uz(-25.1)], [uz(-29.05), uz(-51.6)]]) for (let u = a + 1.6; u < b - 0.8; u += 3.2) {
        fq(Gl, F, u - 0.4, u + 0.4, 0.9, 8.3, -0.035); col(Mt, K.mull); fq(Mt, F, u - 0.45, u - 0.4, 0.9, 8.3, -0.05); fq(Mt, F, u + 0.4, u + 0.45, 0.9, 8.3, -0.05); fq(Mt, F, u - 0.45, u + 0.45, 4.5, 4.56, -0.05); col(Pc, C.panel);
      }
      col(Pc, C.panelD); for (const y of [4.5]) fq(Pc, F, 0, uz(-51.6), y - 0.02, y + 0.02, -0.03); }

    // ---- west faces and the lower west wing (panels, square windows)
    { const F = frame(DX0, -9.3, -1, 0), L = DZS + 9.3;
      col(Pc, C.panel); fq(Pc, F, 0, L, 0, RF0, 0);
      for (let u = 2.5; u < L - 1; u += 3.4) { fq(Gl, F, u - 0.65, u + 0.65, 5.4, 7.6, -0.035); col(Mt, K.mull); fq(Mt, F, u - 0.7, u + 0.7, 5.35, 5.42, -0.05); fq(Mt, F, u - 0.7, u + 0.7, 7.58, 7.65, -0.05); col(Pc, C.panel); }
      fq(Gl, F, 20, 22.2, 0.02, 2.6, -0.035); col(Mt, K.dark); fbx(Mt, F, 19.9, 22.3, 2.6, 2.7, -0.06, 0); fbx(Mt, F, 21.05, 21.15, 0.02, 2.6, -0.06, 0);
      col(Pc, C.panelD); for (let u = 1.2; u < L; u += 3.4) fq(Pc, F, u - 0.02, u + 0.02, 0, RF0, -0.03); fq(Pc, F, 0, L, 4.4, 4.44, -0.03); }
    { const F = frame(DX0, -44.6, -1, 0); col(Pc, C.panel); fq(Pc, F, 0, 35.3, 7.2, RF0, 0); }
    const wing = [[-46.2, -44.6], [-30.75, -44.6], [-30.75, -41.05], [DX0, -41.05], [DX0, -12.65], [-31.0, -12.65], [-31.0, -9.3], [-46.2, -9.3]];
    {
      const WY = 7.2;
      col(Pc, C.panel); ext(Pc, wing, 0, WY);
      col(Pc, C.roofW); ext(Pc, kit.offset(wing, -0.25), WY - 0.1, WY + 0.04);
      col(Pc, C.cope); ext(Pc, kit.offset(wing, 0.06), WY, WY + 0.35, [kit.offset(wing, -0.25)]);
      // windows: a row of square ones up high, taller ones below on the west and north
      const fr = [[frame(-46.2, -44.6, -1, 0), 35.3], [frame(-30.75, -44.6, 0, -1), 15.45], [frame(-46.2, -9.3, 0, 1), 15.2]];
      for (const [F, L] of fr) for (let u = 1.8; u < L - 1; u += 3.0) {
        fq(Gl, F, u - 0.6, u + 0.6, 4.6, 5.9, -0.035); col(Mt, K.mull); fq(Mt, F, u - 0.65, u + 0.65, 4.55, 4.62, -0.05); fq(Mt, F, u - 0.65, u + 0.65, 5.88, 5.95, -0.05);
        if (Math.round(u / 3) % 2) { fq(Gl, F, u - 0.6, u + 0.6, 1.0, 2.8, -0.035); fq(Mt, F, u - 0.65, u + 0.65, 0.95, 1.02, -0.05); fq(Mt, F, u - 0.65, u + 0.65, 2.78, 2.85, -0.05); }
        col(Pc, C.panelD); fq(Pc, F, u + 1.48, u + 1.52, 0, WY, -0.03);
      }
      // service door with a small canopy on the north face, exterior stair rail
      const F = frame(-30.75, -44.6, 0, -1);
      fq(Gl, F, 2.0, 3.8, 0.02, 2.5, -0.035); col(Mt, K.door); fbx(Mt, F, 1.9, 3.9, 2.5, 2.6, -0.06, 0); col(Mt, K.dark); fbx(Mt, F, 1.7, 4.1, 2.95, 3.1, -1.2, 0);
      col(Mt, K.rail); beam(Mt, [-34.5, 0.95, -45.6], [-30.9, 0.95, -45.6], 0.05, 0.05); for (const x of [-34.5, -32.7, -30.9]) bx(Mt, x - 0.025, x + 0.025, 0, 0.95, -45.62, -45.58);
    }

    // ---- courtyard (south) face: a two-storey glass curtain wall with a white fascia
    { const F = frame(DX0, DZS, 0, 1), L = 10.56 - DX0;
      glassWall(F, 0, L, { pitch: 1.5, band0: 4.35, band1: 4.75, curb: 0.55, bandC: C.panel });
      col(Mt, K.dark); fbx(Mt, F, 8.6, 10.5, 0.02, 2.55, -0.1, 0.12); }
    // ---- link between the halls: two-storey glass toward the courtyard, one-storey lobby on Illinois Street
    {
      const LY2 = 8.7, LY1 = 4.6;
      { const F = frame(10.56, DZS, -1, 0); glassWall(F, 0, 31.8 - DZS, { h: LY2, pitch: 1.2, bandC: C.panel }); }
      col(Bk, B.link); bx(Bk, 10.56, 12.9, 0, LY2, 31.8, 34.5);
      col(Pc, C.panel); bx(Pc, 10.56, DX1, LY1, LY2, 34.5, 34.75);
      col(Pc, C.white); ext(Pc, rr(10.3, DX1 + 0.3, DZS + 0.5, 34.9), LY2, LY2 + 0.55);
      { const F = frame(DX1, 34.5, 1, 0); col(Pc, C.panel); fq(Pc, F, 0, 14.55, 0, LY2, 0);
        for (let u = 1.5; u < 14; u += 3) for (const [y0, y1] of [[0.9, 3.6], [5.2, 8.0]]) { fq(Gl, F, u - 0.5, u + 0.5, y0, y1, -0.04); col(Mt, K.mull); fq(Mt, F, u - 0.55, u + 0.55, y0 - 0.06, y0, -0.05); fq(Mt, F, u - 0.55, u + 0.55, y1, y1 + 0.06, -0.05); col(Pc, C.panel); } }
      // lobby block (brick, a white fascia band), brick wall beside Wardall
      col(Bk, B.link);
      bx(Bk, 12.9, 20.5, 0, LY1, 34.5, 39.0); bx(Bk, 20.5, 22.9, 0, LY1, 34.5, 43.45); bx(Bk, 31.4, DX1, 0, LY1, 34.5, 43.45);
      col(Pc, C.white); bx(Pc, 12.85, DX1 + 0.08, LY1, LY1 + 0.45, 34.4, 39.1); bx(Pc, 20.45, DX1 + 0.08, LY1, LY1 + 0.45, 39.0, 43.55);
      // lobby glass with three pairs of doors (dark frames)
      { const F = frame(22.9, 43.0, 0, 1), L = 31.4 - 22.9;
        fq(Gl, F, 0, L, 0.02, 3.4, 0); col(Mt, K.dark);
        for (let i = 0; i <= 10; i++) { const u = L * i / 10; fbx(Mt, F, Math.max(0, u - 0.05), Math.min(L, u + 0.05), 0.02, 3.4, -0.06, 0.04); }
        fbx(Mt, F, 0, L, 2.45, 2.55, -0.06, 0.04); fbx(Mt, F, 0, L, 3.35, 3.45, -0.06, 0.04);
        col(Mt, K.frame); for (const u of [1.7, 4.25, 6.8]) fbx(Mt, F, u - 0.85, u + 0.85, 2.3, 2.45, -0.07, 0.03);
      }
      // aluminium windows in the brick
      for (const [F, us] of [[frame(31.4, 43.45, 0, 1), [1.9]], [frame(12.9, 39.0, 0, 1), [2.0, 5.6]]]) for (const u of us) {
        fq(Gl, F, u - 0.95, u + 0.95, 0.9, 3.4, -0.035); col(Mt, K.mull); fq(Mt, F, u - 1, u + 1, 0.85, 0.92, -0.05); fq(Mt, F, u - 1, u + 1, 3.38, 3.45, -0.05); fq(Mt, F, u - 0.03, u + 0.03, 0.9, 3.4, -0.05);
      }
      // the long white flat canopy on square columns, out to the drive
      const CX0 = 22.75, CX1 = 31.55, CZ1 = 58.95, CY = 3.6;
      col(Pc, C.white);
      bx(Pc, CX0, CX1, CY, CY + 0.42, 43.45, CZ1); bx(Pc, CX0 - 0.06, CX1 + 0.06, CY + 0.42, CY + 0.82, 43.45, CZ1 + 0.06);
      bx(Pc, CX0 - 0.1, CX1 + 0.1, CY + 0.82, CY + 0.9, 43.45, CZ1 + 0.1);
      for (const z of [CZ1 - 0.35, 50.3]) for (const x of [CX0 + 0.35, CX1 - 0.35]) { bx(Pc, x - 0.2, x + 0.2, 0, CY, z - 0.2, z + 0.2); colBox(x - 0.2, x + 0.2, z - 0.2, z + 0.2, CY); }
      col(Pc, C.conc); slab(Pc, CX0 - 1, CX1 + 1, 43.45, CZ1);
      // concrete bowl planters with flowers, block benches, bins
      for (const [x, z] of [[CX0 - 1.4, 56.5], [CX1 + 1.4, 56.5], [CX1 + 1.6, 46]]) {
        add(col(Pc, C.conc), new THREE.CylinderGeometry(0.75, 0.5, 0.5, 14, 1).translate(x, 0.25, z)); col(Pc, C.soil); cyl(Pc, 0.66, 0.66, 0.04, x, 0.47, z, 12);
        shrub(x, 0.45, z, 0.4, 1.2, [1.15, 0.9, 1.05]); colBox(x - 0.7, x + 0.7, z - 0.7, z + 0.7, 0.5);
      }
      col(Pc, C.seat); for (const z of [45.5, 47.8]) { bx(Pc, CX1 - 1.4, CX1 - 0.6, 0, 0.45, z - 0.5, z + 0.5); colBox(CX1 - 1.4, CX1 - 0.6, z - 0.5, z + 0.5, 0.45); }
      col(Mt, K.bike); cyl(Mt, 0.3, 0.3, 0.95, CX1 + 1.0, 0, 52, 10); cyl(Mt, 0.3, 0.3, 0.95, CX0 - 1.0, 0, 51, 10);
      shrub(CX1 + 2.2, 0, 44.5, 1.0, 1.4); shrub(CX0 - 2.0, 0, 44.8, 1.1, 1.5); tree(CX1 + 4, 0, 45.5, 5.5, 'conifer');
    }
    colPoly([[DX0, -55.7], [-21.5, -55.7], [-21.5, DG], [11.8, DG], [11.8, -45.8], [18.6, -45.8], [18.6, -51.8], [DX1, -51.8], [DX1, 43.45], [20.5, 43.45], [20.5, 39.0], [12.9, 39.0], [12.9, 31.8], [10.56, 31.8], [10.56, DZS], [DX0, DZS], [DX0, -12.65], [-31.0, -12.65], [-31.0, -9.3], [-46.2, -9.3], [-46.2, -44.6], [-30.75, -44.6], [-30.75, -41.05], [DX0, -41.05]], 10);
  }

  // ================================================================ COURTYARD between Wardall and the dining hall
  {
    const z0 = DZS + 0.05, z1 = WZ0;
    col(Pc, C.paver); slab(Pc, -19.5, 10.5, z0, z1);
    col(Pc, C.conc); slab(Pc, -24.9, -19.5, 25, 29); slab(Pc, -19.5, 10.5, z1 - 2.0, z1 - 1.2, 0.1);
    // angular white seat walls (zigzag), chairs, bollard lights
    col(Pc, C.seat);
    const zig = [[-11, 31.0], [-7.5, 27.0], [-3.0, 28.4], [1.5, 24.2], [5.0, 25.6]];
    for (let i = 0; i < zig.length - 1; i++) {
      const [a, b] = [zig[i], zig[i + 1]];
      beam(Pc, [a[0], 0.24, a[1]], [b[0], 0.24, b[1]], 0.62, 0.48);
      const L = Math.hypot(b[0] - a[0], b[1] - a[1]), ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
      const [cx, cz] = W((a[0] + b[0]) / 2, (a[1] + b[1]) / 2); kit.collideBox(cx, cz, L, 0.62, ang - PHI, 0.48);
    }
    col(Pc, C.seat); bx(Pc, 4.2, 7.6, 0, 0.45, 28.6, 29.4); colBox(4.2, 7.6, 28.6, 29.4, 0.45);
    col(Mt, K.dark); bx(Mt, 5.2, 6.6, 0.45, 1.1, 28.7, 28.85);
    col(Mt, K.orange); for (const [x, z] of [[-9.5, 25.5], [-8.2, 24.6], [-5.6, 31.2]]) { bx(Mt, x - 0.45, x + 0.45, 0, 0.42, z - 0.45, z + 0.45); bx(Mt, x - 0.45, x + 0.45, 0.42, 0.85, z + 0.3, z + 0.45); }
    col(Mt, K.bollard); for (const [x, z] of [[-14, 30.8], [-2, 31.4], [8, 30.6], [-16, 22.5], [3.5, 21.6]]) { cyl(Mt, 0.1, 0.1, 0.95, x, 0, z, 8); col(Mt, K.frame); cyl(Mt, 0.11, 0.11, 0.08, x, 0.95, z, 8); col(Mt, K.bollard); }
    // grass strips along the dining hall and young trees in tree grates
    for (let x = -17; x < 9; x += 1.3) if (x < -16.2 || x > -14.5) shrub(x, 0, z0 + 0.9 + ((x * 5.3) % 1) * 0.3, 0.5, 1.1, [1.05, 1.05, 0.85]);
    for (let x = -12; x < 2; x += 1.2) shrub(x, 0, 32.2, 0.4, 1.0, [1.05, 1.05, 0.85]);
    col(Mt, K.dark); for (const [x, z] of [[2.8, 30.3], [-2.9, 23.9], [-14.5, 27.5]]) bx(Mt, x - 0.7, x + 0.7, 0.08, 0.1, z - 0.7, z + 0.7);   // tree grates (the trees are the map's)
    tree(-14.5, 0, 27.5, 5.5, 'orn');
    // terraced planters with seating steps at the west end; conifers and shrubs on top
    for (const [za, zb] of [[DZS + 0.05, 25.0], [29.0, WZ0]]) {
      col(Pc, C.conc); bx(Pc, -24.9, -20.0, 0, 0.95, za, zb); col(Pc, C.soil); bx(Pc, -24.75, -20.15, 0.95, 1.0, za + 0.15, zb - 0.15);
      col(Pc, C.step); bx(Pc, -20.0, -19.2, 0, 0.32, za, zb); bx(Pc, -20.0, -19.6, 0.32, 0.64, za, zb);
      colBox(-24.9, -19.2, za, zb, 0.95);
      const zc = (za + zb) / 2;
      tree(-23.6, 0.95, zc, 5.0, 'conifer'); tree(-21.6, 0.95, zc + (za < 24 ? 1.2 : -1.2), 4.2, 'conifer');
      shrub(-22.5, 0.95, za + 0.9, 1.0, 1.4); shrub(-22.0, 0.95, zb - 0.9, 0.9, 1.3, [0.9, 1.0, 0.85]);
    }
  }

  // ================================================================ bike parking, repair stand, hedges (OSM)
  function rack(x0, x1, z, step = 1.1, alongX = true) {
    col(Mt, K.bike);
    for (let s = x0; s <= x1 + 0.01; s += step) {
      const [p, q] = alongX ? [[s, z - 0.35], [s, z + 0.35]] : [[z - 0.35, s], [z + 0.35, s]];
      bx(Mt, p[0] - 0.025, p[0] + 0.025, 0, 0.82, p[1] - 0.025, p[1] + 0.025); bx(Mt, q[0] - 0.025, q[0] + 0.025, 0, 0.82, q[1] - 0.025, q[1] + 0.025);
      beam(Mt, [p[0], 0.82, p[1]], [q[0], 0.82, q[1]], 0.05, 0.05);
    }
  }
  col(Pc, C.conc); slab(Pc, -48.2, -32.4, -56.8, -51.6); slab(Pc, -28.9, -18.5, 67.8, 80.4);
  rack(-47.4, -33.4, -55.4); rack(-47.4, -33.4, -53.0);
  rack(-28.2, -19.2, 70.5); rack(-28.2, -19.2, 74.0); rack(-28.2, -19.2, 77.5);
  { col(Mt, '#2f3a48'); bx(Mt, -28.68, -28.52, 0, 1.45, 71.32, 71.48); beam(Mt, [-28.6, 1.4, 71.4], [-28.6, 1.4, 71.9], 0.06, 0.06); col(Mt, K.dark); cyl(Mt, 0.05, 0.05, 0.6, -28.2, 0, 71.9, 6); }
  for (let x = -28.0; x <= -20.2; x += 1.1) shrub(x, 0, 67.3, 0.95, 1.3, [0.85, 0.95, 0.85]);
  for (let x = -24; x <= 10; x += 3.8) shrub(x, 0, WZ1 + 2.3, 0.8, 1.5);
  // the black University of Illinois hall sign on two posts by the drive (its small lettering is not modelled)
  col(Mt, K.dark); bx(Mt, 3.2, 3.3, 0, 1.75, 69.45, 69.55); bx(Mt, 5.7, 5.8, 0, 1.75, 69.45, 69.55); bx(Mt, 3.05, 5.95, 0.55, 1.75, 69.4, 69.6);
  col(Mt, K.orange); bx(Mt, 3.05, 5.95, 1.75, 1.85, 69.4, 69.6); colBox(3.05, 5.95, 69.4, 69.6, 1.8);

  // ================================================================ A/C CENTER (Student-Staff Air Conditioning Center)
  {
    const AX0 = -117.2, AX1 = -95.3, AZ0 = 22.0, AZ1 = 38.7, AY = 11.6;
    col(Bk, B.ac); bx(Bk, AX0, AX1, 0.5, AY, AZ0, AZ1);
    col(Pc, C.conc); ext(Pc, kit.offset(rr(AX0, AX1, AZ0, AZ1), 0.06), 0, 0.5);
    col(Pc, C.cope); ext(Pc, kit.offset(rr(AX0, AX1, AZ0, AZ1), 0.08), AY, AY + 0.6, [kit.offset(rr(AX0, AX1, AZ0, AZ1), -0.35)]);
    col(Pc, C.roofW); hpave(Pc, AX0 + 0.3, AX1 - 0.3, AZ0 + 0.3, AZ1 - 0.3, AY + 0.3);
    const fE = frame(AX1, AZ1, 1, 0), fN = frame(AX1, AZ0, 0, -1), fW = frame(AX0, AZ0, -1, 0), fS = frame(AX0, AZ1, 0, 1);
    const louvre = (F, u, y, w, h) => { col(Mt, K.louvre); fbx(Mt, F, u - w / 2, u + w / 2, y, y + h, -0.06, 0.02); col(Mt, '#6e7274'); for (let yy = y + 0.12; yy < y + h - 0.05; yy += 0.2) fbx(Mt, F, u - w / 2 + 0.05, u + w / 2 - 0.05, yy, yy + 0.05, -0.12, -0.05); };
    const sdoor = (F, u) => { col(Mt, K.door); fbx(Mt, F, u - 0.5, u + 0.5, 0.02, 2.25, -0.05, 0.02); col(Pc, C.conc); fbx(Pc, F, u - 0.65, u + 0.65, 2.25, 2.45, -0.12, 0.02); fbx(Pc, F, u - 0.9, u + 0.9, -0.2, 0.12, -1.3, 0); };
    // east (parking aisle): roll-up door, a steel door, a big intake louvre, lamp
    col(Mt, K.rollup); fbx(Mt, fE, 2.2, 6.0, 0.02, 4.4, -0.04, 0.02);
    col(Mt, '#8e918f'); for (let y = 0.3; y < 4.4; y += 0.3) fbx(Mt, fE, 2.2, 6.0, y, y + 0.04, -0.07, -0.03);
    col(Pc, C.conc); fbx(Pc, fE, 2.0, 6.2, 4.4, 4.7, -0.1, 0.02); fbx(Pc, fE, 1.8, 6.4, -0.2, 0.1, -2.0, 0);
    sdoor(fE, 9.6); louvre(fE, 12.8, 6.5, 4.2, 3.0);
    col(Mt, K.dark); fbx(Mt, fE, 4.0, 4.3, 5.2, 5.5, -0.4, 0);
    // north: steel door, two louvres; west: louvres; south (cooling units above): louvres low, a window row
    sdoor(fN, 5.0); louvre(fN, 10.5, 7.0, 3.2, 2.6); louvre(fN, 16.5, 7.0, 3.2, 2.6);
    louvre(fW, 5.0, 2.5, 2.6, 2.2); louvre(fW, 11.7, 2.5, 2.6, 2.2); louvre(fW, 8.4, 8.0, 3.0, 2.0);
    louvre(fS, 4.0, 1.0, 3.0, 2.4); louvre(fS, 18.0, 1.0, 3.0, 2.4);
    for (let u = 7.5; u <= 14.5; u += 1.75) { fq(Gl, fS, u - 0.6, u + 0.6, 8.6, 10.4, -0.04); col(Pc, C.conc); fbx(Pc, fS, u - 0.7, u + 0.7, 8.45, 8.6, -0.1, 0); }
    for (let u = 3.0; u <= 18.0; u += 2.5) fq(Gl, fN, u - 0.5, u + 0.5, 9.4, 10.6, -0.04);
    // rooftop cooling units along the south edge (three dark boxes in the satellite view), exhaust fans
    for (const [x0, x1] of [[-115.3, -110.3], [-105.7, -103.0], [-100.6, -98.3]]) {
      col(Mt, K.ctw); bx(Mt, x0, x1, AY + 0.3, AY + 2.6, AZ1 - 2.9, AZ1 - 0.45);
      col(Mt, K.louvre); for (let y = AY + 0.6; y < AY + 2.2; y += 0.25) bx(Mt, x0 + 0.1, x1 - 0.1, y, y + 0.06, AZ1 - 0.5, AZ1 - 0.38);
      const n = Math.max(1, Math.round((x1 - x0) / 2.4));
      for (let i = 0; i < n; i++) { const x = x0 + (x1 - x0) * (i + 0.5) / n; col(Mt, K.dark); cyl(Mt, 0.95, 0.95, 0.5, x, AY + 2.6, AZ1 - 1.68, 14); col(Mt, '#25282a'); cyl(Mt, 0.8, 0.8, 0.02, x, AY + 3.1, AZ1 - 1.68, 12); }
    }
    col(Mt, K.rtu); for (const [x, z] of [[-112, 26], [-101, 27]]) { cyl(Mt, 0.5, 0.55, 0.7, x, AY + 0.3, z, 10); cyl(Mt, 0.62, 0.62, 0.12, x, AY + 1.0, z, 10); }
    col(Mt, K.rail); for (const x of [-116.6, -95.9]) { bx(Mt, x - 0.03, x + 0.03, AY + 0.6, AY + 1.7, AZ0 + 0.2, AZ0 + 0.26); }
    colBox(AX0, AX1, AZ0, AZ1, 12.2);
    shrub(-116, 0, AZ0 - 1.2, 1.2, 1.6); shrub(-113.5, 0, AZ0 - 1.0, 0.9, 1.3); shrub(-96.6, 0, AZ1 + 1.1, 1.0, 1.4);
  }

  // ---------------------------------------------------------------- materials and meshes
  const brickM = kit.material({ color: '#ffffff', kind: 0, vertexColors: true });
  const precast = kit.material({ color: '#ffffff', kind: 2, rough: 0.85, vertexColors: true });
  const glass = kit.material({ color: '#1d262b', kind: 4 });
  const metal = kit.material({ color: '#ffffff', kind: 5, rough: 0.55, metal: 0.35, vertexColors: true });
  const fin2 = (M) => {
    for (const [c, T] of Object.entries(M.t)) {
      if (!T.length) continue;
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(T, 3)); g.computeVertexNormals();
      if (M.vc) kit.tint(g, c);
      M.g.push(g);
    }
    for (const g of M.g) if (!g.attributes.normal) g.computeVertexNormals();
    return M.g;
  };
  const group = new THREE.Group();
  group.add(kit.merge(fin2(Bk), brickM), kit.merge(fin2(Pc), precast), kit.merge(fin2(Gl), glass), kit.merge(fin2(Mt), metal));
  group.rotation.y = PHI; group.position.set(OX, 0, OZ);
  return { object: group };
}
