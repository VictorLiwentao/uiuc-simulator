// Siebel Center for Design (Bohlin Cywinski Jackson with Ratio Design; landscape Terry Guen Design Associates; opened
// 2021), 1208 S Fourth Street, at the west end of the Military Axis green between Huff Hall and the Art and Design
// Building. Modelled from BCJ's and the AIA's photos (Jeffrey Totaro: dusk aerial from the east, the Fourth Street
// front, the south wing's east end from the birch grove, the plaza front), a University news photo of the north glass
// box, BCJ's north-south building section, and Esri aerial imagery for the plan:
//  - a long, low, highly transparent pavilion over an earth-sheltered lower level;
//  - the central "public axis" hall under one big monopitch roof: low (about 6 m) on the south, rising to a thin
//    cantilevered tip about 9.5 m up on the north, where a sloped clerestory wedge brings in north light; white
//    linear-metal soffit and a razor-thin white fascia; on top a pale membrane with six strips of solar panels and
//    two rows of round skylight drums;
//  - glazed ends: the Fourth Street entrance (a glass vestibule under a white canopy) between two blank limestone
//    volumes in big buff ashlar panels, with three old Austrian pines, a low limestone screen wall and a monument
//    sign; and the east front on the plaza, set on the diagonal, with a projecting glass bay under a wood-soffit roof
//    ("SCD" in yellow letters beside the doors);
//  - a one-storey glass south wing with a deep flat overhanging roof, its east end cut on the diagonal toward the
//    green, sloped clerestory glazing for the lower level running along its foot in a gravel strip; a birch grove;
//  - a glass box at the north-east corner (white metal-panel north side, graphic panels in its glass);
//  - the plaza: a raised paver terrace stepping down three steps to the green, with café tables in bright colours,
//    planting beds and boulders along the south wing, and bollard lights along the walks.
// Inferred (no photo): the north (Huff Hall) side, modelled as limestone with tall windows under the roof wedge,
// and the south face's details beyond the overhang and clerestory glazing seen in the section.
import { GROUND } from '../layers.js';
import { FONT } from './facade-kit.js';
export const meta = {
  name: 'Siebel Center for Design',
  osm: ['w900185291'],
  flyover: { r: 80, h: 30, y: 6, a0: 0.25, center: [-452, 512] },
};

export function build(kit) {
  const { THREE } = kit;
  const group = new THREE.Group();
  const fp = kit.footprint('w900185291');

  // ---------------------------------------------------------------- the footprint's corners (OSM w900185291)
  // Picked from kit.footprint by nearest vertex, so the model follows the map's outline exactly.
  const RAW = {
    E0: [-399.07, 521.9], SE: [-409.06, 534.53], S2: [-429.16, 531.31], S3: [-435.07, 531.39], S4: [-434.67, 528.81],
    S5: [-438.06, 528.44], S6: [-438.33, 531.39], S7: [-446.35, 529.3], S8: [-462.54, 527.77], S9: [-474.61, 528.78],
    S10: [-474.4, 526.69], S11: [-477.63, 526.37], S12: [-477.67, 526.64], S13: [-481.8, 526.17], S14: [-481.58, 523.51],
    S15: [-485.5, 523.24], S16: [-485.56, 524.42], SW: [-495.8, 526.92], W18: [-491.71, 511.23], W19: [-487.85, 511.61],
    W20: [-487.88, 508.25], W21: [-489.54, 508.26], W22: [-489.55, 506.68], W23: [-489.58, 502.51], W24: [-487.9, 502.49],
    W25: [-487.93, 499.75], W26: [-495.31, 499.79], NW: [-499.04, 488.5], N28: [-440.2, 488.59], N29: [-440.16, 490.48],
    N30: [-420.8, 490.44], N31: [-420.74, 499.5], F32: [-424.82, 499.52], F33: [-428.63, 512.21], F34: [-430.2, 517.56],
  };
  const R = fp ? fp.outer : Object.values(RAW);
  const Q = {};
  for (const [k, [x, z]] of Object.entries(RAW)) {
    let best = null, bd = 3;
    for (const p of R) { const d = Math.hypot(p[0] - x, p[1] - z); if (d < bd) { bd = d; best = p; } }
    Q[k] = best ? [best[0], best[1]] : [x, z];
  }

  // ---------------------------------------------------------------- levels (m)
  const PLZ = 0.45;                               // plaza terrace (three 0.15 m steps)
  const FS = 1.1;                                 // south wing floor (glass sill); lower level lit by sloped glazing
  const SR0 = 5.0, SR1 = 5.45;                    // south wing roof: soffit, top
  const NB = 6.0, NBP = 6.35;                     // north block roof, parapet coping
  const NWT = 6.55, SWT = 6.05;                   // the two limestone volumes on Fourth Street
  const XB0 = 6.45, XB1 = 6.9;                    // north glass box roof plate
  const RZS = 518.5, RZN = 494.0, RYS = 6.4, RYN = 9.6, RT = 0.32;   // big roof: south / north edge z and top y, edge thickness
  const yT = (z) => RYS + (RZS - z) * (RYN - RYS) / (RZS - RZN);    // top of the big roof at z
  const yU = (z) => yT(z) - RT;                                     // its soffit
  const WZ0 = 496.3, WZ1 = 497.6, WY1 = 6.9;      // north clerestory wedge: top (under the roof) to foot (on a curb)
  const RXW = -490.9;                             // big roof's west edge (2.9 m past the entrance glass)

  // ---------------------------------------------------------------- palette (vertex colours; bucket materials are white)
  const C = {
    lime: '#c6bca6', limeB: '#bcb19b', limeL: '#d0c7b4', joint: '#8c8373', cope: '#cfc7b6',
    glass: '#3d5b69', glassL: '#4b6a78', glassN: '#42606e', sky: '#c9d7dc', alu: '#c9ced1', aluD: '#8f979c', white: '#eef0ef',
    soffit: '#c3c8ca', slat: '#9fa6a9', memb: '#d1d4d4', membD: '#b9bdbe', solar: '#1e2a3b', solarF: '#9aa2a8',
    wood: '#c99b63', woodD: '#b98a55', dark: '#2a2d30', door: '#3a3f43', yellow: '#f2c21a',
    conc: '#c3beb3', pave: '#aaa69e', paveL: '#bdb9b0', gravel: '#9d9a93', soil: '#4e4436', curb: '#b8b3a8',
    shrub: '#4f7e2e', shrub2: '#62903a', grass2: '#6d8f3c', rock: '#9a958b', rock2: '#857f74', bollard: '#52575b', lamp: '#e9e4d2',
  };
  const rgbC = new Map();
  const rgb = (h) => { let v = rgbC.get(h); if (!v) { const c = new THREE.Color(h); v = [c.r, c.g, c.b]; rgbC.set(h, v); } return v; };
  const shade = (h, f) => { const c = new THREE.Color(h).multiplyScalar(f); return '#' + c.getHexString(); };

  // ---------------------------------------------------------------- buckets: raw triangles (+colour) and geometries
  const mk = () => ({ t: [], c: [], g: [] });
  const Sm = mk(), Mt = mk(), Gl = mk();     // smooth (limestone, paving, roofing, wood, planting), metal, glass
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const crs = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  function tri(M, a, b, c, hint, col) {
    if (hint && dot(crs(sub(b, a), sub(c, a)), hint) < 0) M.t.push(...a, ...c, ...b); else M.t.push(...a, ...b, ...c);
    const k = rgb(col); M.c.push(...k, ...k, ...k);
  }
  const quad = (M, a, b, c, d, hint, col) => { tri(M, a, b, c, hint, col); tri(M, a, c, d, hint, col); };
  const geo = (M, g, col) => { M.g.push(kit.tint(g.index ? g.toNonIndexed() : g, col)); return g; };
  const bx = (M, x0, x1, y0, y1, z0, z1, col) => geo(M, kit.box(x1 - x0, y1 - y0, z1 - z0, (x0 + x1) / 2, y0, (z0 + z1) / 2), col);
  const prism = (M, ring, y0, y1, col) => geo(M, kit.extrude(ring, y0, y1), col);
  // a box along the segment a->b (plan), th thick, centred 'off' to the left of a->b
  function seg(M, a, b, y0, y1, th, col, off = 0) {
    const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz);
    if (L < 1e-3) return;
    const g = new THREE.BoxGeometry(L, y1 - y0, th);
    g.rotateY(-Math.atan2(dz, dx));
    g.translate((a[0] + b[0]) / 2 - dz / L * off, (y0 + y1) / 2, (a[1] + b[1]) / 2 + dx / L * off);
    geo(M, g, col);
  }
  const V3 = THREE.Vector3, UP = new V3(0, 1, 0);
  // a bar between two 3D points: square (w x h) or round (r)
  function beam(M, p, q, w, h, col) {
    const P = new V3(...p), Qv = new V3(...q), L = P.distanceTo(Qv);
    const g = new THREE.BoxGeometry(w, h, L);
    const up = Math.abs(Qv.clone().sub(P).normalize().y) > 0.95 ? new V3(1, 0, 0) : UP;
    g.applyMatrix4(new THREE.Matrix4().lookAt(P, Qv, up));
    g.translate((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2); geo(M, g, col);
  }
  function rod(M, p, q, r, col, s = 6) {
    const a = new V3(...p), b = new V3(...q), d = b.clone().sub(a), L = d.length();
    const g = new THREE.CylinderGeometry(r, r, L, s, 1, true);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, d.normalize()));
    g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2); geo(M, g, col);
  }

  // ---------------------------------------------------------------- edge frames: u along a->b, o outward, y up
  // 'out' is a plan point on the outside; the normal is flipped to face it.
  function E(a, b, out) {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]), t = [(b[0] - a[0]) / L, (b[1] - a[1]) / L];
    let n = [t[1], -t[0]];
    const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    if ((out[0] - m[0]) * n[0] + (out[1] - m[1]) * n[1] < 0) n = [-n[0], -n[1]];
    return { a, b, L, t, n };
  }
  const P = (e, u, y, o = 0) => [e.a[0] + e.t[0] * u + e.n[0] * o, y, e.a[1] + e.t[1] * u + e.n[1] * o];
  const at = (e, u, o = 0) => [e.a[0] + e.t[0] * u + e.n[0] * o, e.a[1] + e.t[1] * u + e.n[1] * o];
  const N3 = (e) => [e.n[0], 0, e.n[1]], T3 = (e) => [e.t[0], 0, e.t[1]];
  const fq = (M, e, u0, u1, y0, y1, o, col) => { if (u1 - u0 > 1e-3 && y1 - y0 > 1e-3) quad(M, P(e, u0, y0, o), P(e, u1, y0, o), P(e, u1, y1, o), P(e, u0, y1, o), N3(e), col); };
  // a box in an edge frame (o0 < o1 outward)
  function eb(M, e, u0, u1, y0, y1, o0, o1, col) {
    if (u1 - u0 < 1e-3 || y1 - y0 < 1e-3 || o1 - o0 < 1e-3) return;
    const g = new THREE.BoxGeometry(u1 - u0, y1 - y0, o1 - o0).toNonIndexed();
    const m = new THREE.Matrix4().makeBasis(new V3(e.t[0], 0, e.t[1]), UP, new V3(e.n[0], 0, e.n[1]));
    g.translate((u0 + u1) / 2, (y0 + y1) / 2, (o0 + o1) / 2); g.applyMatrix4(m); g.translate(e.a[0], 0, e.a[1]);
    // a left-handed basis mirrors the box: swap two corners of every triangle to keep the faces outward
    if (e.t[0] * e.n[1] - e.t[1] * e.n[0] < 0) {
      const p = g.attributes.position, nn = g.attributes.normal;
      for (let i = 0; i < p.count; i += 3) for (let k = 0; k < 3; k++) { const t = p.getComponent(i + 1, k); p.setComponent(i + 1, k, p.getComponent(i + 2, k)); p.setComponent(i + 2, k, t); }
      g.deleteAttribute('normal');
    }
    geo(M, g, col);
  }
  // rectangle minus rectangles: [[u0,u1,y0,y1], ...]
  function rsub(r, holes) {
    let out = [r];
    for (const h of holes) {
      const nx = [];
      for (const [u0, u1, y0, y1] of out) {
        if (h[0] >= u1 || h[1] <= u0 || h[2] >= y1 || h[3] <= y0) { nx.push([u0, u1, y0, y1]); continue; }
        if (h[0] > u0) nx.push([u0, h[0], y0, y1]);
        if (h[1] < u1) nx.push([h[1], u1, y0, y1]);
        const a = Math.max(u0, h[0]), b = Math.min(u1, h[1]);
        if (h[2] > y0) nx.push([a, b, y0, h[2]]);
        if (h[3] < y1) nx.push([a, b, h[3], y1]);
      }
      out = nx;
    }
    return out.filter(([u0, u1, y0, y1]) => u1 - u0 > 0.01 && y1 - y0 > 0.01);
  }
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  // ---------------------------------------------------------------- limestone: big buff ashlar panels
  // Courses of varied height, panels 1.2-2.8 m long, each slightly proud of a darker joint backing and a touch
  // different in tone; openings are cut out with stone reveals, a recessed glass pane and a slim dark frame.
  const COURSES = [0.78, 0.46, 0.78, 0.6, 0.46, 0.78, 0.6, 0.78, 0.46, 0.6];
  function stone(e, u0, u1, y0, y1, holes = [], o = 0) {
    for (const [a, b, c, d] of rsub([u0, u1, y0, y1], holes)) fq(Sm, e, a, b, c, d, o - 0.012, C.joint);
    let y = y0, row = Math.floor(rnd() * 4);
    while (y < y1 - 0.02) {
      const h = Math.min(COURSES[row++ % COURSES.length], y1 - y);
      const yb = y1 - (y + h) < 0.2 ? y1 : y + h;
      let u = u0 - rnd() * 1.4;
      while (u < u1) {
        const L = 1.2 + rnd() * 1.6, ua = Math.max(u0, u), ub = Math.min(u1, u + L);
        const tone = 0.95 + rnd() * 0.08;
        for (const [a, b, c, d] of rsub([ua, ub, y, yb], holes)) {
          const g = 0.007;
          fq(Sm, e, a + (a > u0 + 0.01 ? g : 0), b - (b < u1 - 0.01 ? g : 0), c + (c > y0 + 0.01 ? g : 0), d - (d < y1 - 0.01 ? g : 0), o + 0.006, shade(C.lime, tone));
        }
        u += L;
      }
      y = yb;
    }
    for (const [a, b, c, d] of holes) {
      const R0 = o + 0.006, R1 = o - 0.22;
      const t = T3(e), nt = [-t[0], 0, -t[2]];
      quad(Sm, P(e, a, c, R0), P(e, a, d, R0), P(e, a, d, R1), P(e, a, c, R1), t, C.limeB);
      quad(Sm, P(e, b, c, R0), P(e, b, d, R0), P(e, b, d, R1), P(e, b, c, R1), nt, C.limeB);
      quad(Sm, P(e, a, d, R0), P(e, b, d, R0), P(e, b, d, R1), P(e, a, d, R1), [0, -1, 0], C.limeB);
      quad(Sm, P(e, a, c, R0), P(e, b, c, R0), P(e, b, c, R1), P(e, a, c, R1), [0, 1, 0], C.limeL);
      fq(Gl, e, a, b, c, d, R1, C.glass);
      for (const [p, q] of [[a, a + 0.06], [b - 0.06, b]]) eb(Mt, e, p, q, c, d, R1 - 0.02, R1 + 0.05, C.dark);
      eb(Mt, e, a, b, c, c + 0.06, R1 - 0.02, R1 + 0.05, C.dark); eb(Mt, e, a, b, d - 0.06, d, R1 - 0.02, R1 + 0.05, C.dark);
      const n = Math.max(1, Math.round((b - a) / 1.6));
      for (let i = 1; i < n; i++) { const m = a + (b - a) * i / n; eb(Mt, e, m - 0.03, m + 0.03, c, d, R1 - 0.02, R1 + 0.04, C.dark); }
    }
  }
  // a stone coping along an edge at the top of a limestone wall
  const coping = (e, u0, u1, y, o0 = -0.25, o1 = 0.05) => eb(Sm, e, u0, u1, y, y + 0.12, o0, o1, C.cope);

  // ---------------------------------------------------------------- glass walls
  // A curtain wall along an edge from u0 to u1, its foot and head given as functions of the plan point (so it can run
  // under the sloping roof): silver aluminium mullions every ~step, transoms at 'tr', at depth o (outward +).
  function curtain(e, u0, u1, bot, top, { step = 1.5, tr = [], o = 0, col = C.glass, mcol = C.alu, mw = 0.06, md = 0.16, sill = true } = {}) {
    const n = Math.max(1, Math.round((u1 - u0) / step)), w = (u1 - u0) / n;
    const yb = (u) => bot(at(e, u)), yt = (u) => top(at(e, u));
    for (let i = 0; i < n; i++) {
      const a = u0 + i * w, b = a + w;
      quad(Gl, P(e, a, yb(a), o), P(e, b, yb(b), o), P(e, b, yt(b), o), P(e, a, yt(a), o), N3(e), col);
      for (const h of tr) if (h > Math.max(yb(a), yb(b)) + 0.15 && h < Math.min(yt(a), yt(b)) - 0.15) eb(Mt, e, a, b, h - mw / 2, h + mw / 2, o - 0.02, o + md * 0.7, mcol);
    }
    for (let i = 0; i <= n; i++) {
      const u = u0 + i * w, ww = i === 0 || i === n ? mw * 1.6 : mw;
      const p = Math.max(u0, u - ww / 2), q = Math.min(u1, u + ww / 2);
      eb(Mt, e, p, q, yb(u), yt(u), o - 0.04, o + md, mcol);
    }
    if (sill) {   // a sill / head rail as a sloped quad pair where the foot is not level
      for (let i = 0; i < n; i++) {
        const a = u0 + i * w, b = a + w;
        quad(Mt, P(e, a, yb(a) + 0.08, o + md), P(e, b, yb(b) + 0.08, o + md), P(e, b, yb(b), o + md), P(e, a, yb(a), o + md), N3(e), mcol);
        quad(Mt, P(e, a, yt(a), o + md), P(e, b, yt(b), o + md), P(e, b, yt(b) - 0.08, o + md), P(e, a, yt(a) - 0.08, o + md), N3(e), mcol);
      }
    }
  }
  const lvl = (y) => () => y;

  // sloped clerestory glazing at the foot of the south wing: from the sill out over a gravel strip, on a low curb
  function clerestory(e, u0, u1) {
    const D = 2.3, y0 = FS - 0.05, y1 = 0.16;
    const n = Math.max(1, Math.round((u1 - u0) / 1.5)), w = (u1 - u0) / n;
    quad(Gl, P(e, u0, y0, 0.02), P(e, u1, y0, 0.02), P(e, u1, y1, D), P(e, u0, y1, D), [e.n[0], 0.9, e.n[1]], C.glassL);
    for (let i = 0; i <= n; i++) { const u = u0 + i * w; beam(Mt, P(e, u, y0 + 0.03, 0.05), P(e, u, y1 + 0.03, D), 0.07, 0.07, C.alu); }
    beam(Mt, P(e, u0, y0 + 0.02, 0.04), P(e, u1, y0 + 0.02, 0.04), 0.09, 0.09, C.alu);
    eb(Sm, e, u0 - 0.2, u1 + 0.2, 0, y1, D - 0.05, D + 0.3, C.curb);
    eb(Sm, e, u0 - 0.2, u1 + 0.2, 0, 0.05, D + 0.3, D + 1.5, C.gravel);
    // ends: glass triangles closing the slope
    for (const u of [u0, u1]) { const t = T3(e); tri(Gl, P(e, u, y0, 0.02), P(e, u, y1, D), P(e, u, y1, 0.02), u === u0 ? [-t[0], 0, -t[2]] : t, C.glassL); }
  }

  // ================================================================ north block and the Fourth Street volumes (limestone)
  const NBZ = WZ1;                                                 // north block's south line (wedge foot)
  const NWX = -480.0;                                              // east end of the taller north-west volume
  prism(Sm, [Q.NW, [NWX, 488.53], [NWX, NBZ], [Q.W25[0], NBZ], Q.W25, Q.W26], NWT - 0.05, NWT, C.limeB);
  prism(Sm, [[NWX, 488.53], Q.N28, Q.N29, [-440.16, NBZ], [NWX, NBZ]], NB - 0.05, NB, C.limeB);
  // roofs: membrane inside a stone coping
  prism(Sm, kit.offset([Q.NW, [NWX, 488.53], [NWX, NBZ], [Q.W25[0], NBZ], Q.W25, Q.W26], -0.3), NWT, NWT + 0.03, C.membD);
  prism(Sm, kit.offset([[NWX, 488.53], Q.N28, Q.N29, [-440.16, NBZ], [NWX, NBZ]], -0.3), NB, NB + 0.03, C.membD);
  { // west face of the north-west volume: one big studio window near the north corner, the name in bronze letters
    const e = E(Q.NW, Q.W26, [-520, 494]);
    stone(e, 0, e.L, 0, NWT, [[1.3, 6.7, 0.95, 3.85]]);
    coping(e, -0.05, e.L + 0.05, NWT);
    // SIEBEL CENTER FOR DESIGN in small dark bronze letters
    const NAME = 'SIEBEL CENTER FOR DESIGN', W = 0.19, HT = 0.27, lw = 0.145, st = 0.02;       // pitch, cap height, letter width, half a stroke
    [...NAME].forEach((ch, i) => {
      for (const [x0, y0, x1, y1] of FONT[ch] || []) {
        let u = 7.05 + i * W + x0 * lw, y = 2.5 + y0 * HT, v = 7.05 + i * W + x1 * lw, w = 2.5 + y1 * HT; const L = Math.hypot(v - u, w - y), a = (v - u) / L * st, b = (w - y) / L * st;
        u -= a; y -= b; v += a; w += b; quad(Mt, P(e, u - b, y + a, 0.026), P(e, u + b, y - a, 0.026), P(e, v + b, w - a, 0.026), P(e, v - b, w + a, 0.026), N3(e), '#4a4238');
      }
    });
    // south return into the entrance court
    const s = E(Q.W26, Q.W25, [-492, 505]);
    stone(s, 0, s.L, 0, NWT); coping(s, 0, s.L, NWT);
  }
  { // north face (toward Huff Hall): limestone with tall studio windows; the box steps down east of NWX
    const e1 = E(Q.NW, [NWX, 488.53], [-480, 470]);
    const H1 = []; for (let u = 3.2; u < e1.L - 2; u += 4.4) H1.push([u, u + 1.5, 0.9, 4.6]);
    stone(e1, 0, e1.L, 0, NWT, H1); coping(e1, -0.05, e1.L, NWT);
    const e2 = E([NWX, 488.53], Q.N28, [-460, 470]);
    const H2 = []; for (let u = 2.2; u < e2.L - 2; u += 4.4) H2.push([u, u + 1.5, 0.9, 4.6]);
    stone(e2, 0, e2.L, 0, NB, H2); coping(e2, 0, e2.L + 0.05, NB);
    // step between the two heights, and the east end of the north block beside the glass box
    const e3 = E([NWX, 488.53], [NWX, NBZ], [-470, 493]); fq(Sm, e3, 0, e3.L, NB, NWT, 0.01, C.limeB); coping(e3, 0, e3.L, NWT);
    const e4 = E(Q.N28, Q.N29, [-430, 489]); stone(e4, 0, e4.L, 0, NB); coping(e4, 0, e4.L, NB);
    // inside the hall: the plain walls of the north block and the south-west volume, seen through the glass
    const iw = E([Q.W25[0], NBZ], [-440.16, NBZ], [-460, 505]); fq(Sm, iw, 0, iw.L, 0, NB, 0, '#d8d7d2');
    const iw2 = E([Q.W25[0], NBZ], Q.W25, [-480, 499]); fq(Sm, iw2, 0, iw2.L, 0, NWT, 0, '#d8d7d2');
    const iw3 = E([Q.S10[0], Q.W19[1]], [Q.S10[0], 526.6], [-460, 518]); fq(Sm, iw3, 0, iw3.L, 0, SR1, 0, '#d8d7d2');
    // the curb the north clerestory wedge stands on
    const e6 = E([Q.W25[0], NBZ], [-440.16, NBZ], [-460, 505]);
    eb(Sm, e6, 0, e6.L, NB - 0.1, WY1, -0.3, 0.0, C.lime);
  }
  // south-west volume: blank limestone, a little lower
  const SWR = [Q.W19, Q.W18, Q.SW, Q.S16, Q.S15, Q.S14, Q.S13, Q.S12, Q.S11, Q.S10, [Q.S10[0], Q.W19[1]]];
  prism(Sm, SWR, SWT - 0.05, SWT, C.limeB);
  prism(Sm, kit.offset(SWR, -0.3), SWT, SWT + 0.03, C.membD);
  {
    const faces = [[Q.W19, Q.W18], [Q.W18, Q.SW], [Q.SW, Q.S16], [Q.S16, Q.S15], [Q.S15, Q.S14], [Q.S14, Q.S13], [Q.S13, Q.S12], [Q.S12, Q.S11], [Q.S11, Q.S10]];
    for (const [a, b] of faces) {
      const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], n = [a[1] - b[1], b[0] - a[0]], k = kit.inside(SWR, m[0] + n[0] * 0.05, m[1] + n[1] * 0.05) ? -1 : 1;
      const e = E(a, b, [m[0] + n[0] * k, m[1] + n[1] * k]);
      if (e.L > 0.6) stone(e, 0, e.L, 0, SWT); else fq(Sm, e, 0, e.L, 0, SWT, 0, C.lime);
      coping(e, -0.02, e.L + 0.02, SWT);
    }
    // its east side shows only as a strip above the south wing roof
    const e = E([Q.S10[0], Q.W19[1]], Q.S10, [-470, 520]); fq(Sm, e, 0, e.L, SR1, SWT, 0.01, C.limeB); coping(e, 0, e.L, SWT);
  }
  // a low limestone screen wall in front of the south-west volume, along Fourth Street (over the lower-level areaway)
  {
    const e = E(Q.W18, Q.SW, [-520, 518]);
    const a = at(e, 3.6, 3.4), b = at(e, e.L + 2.6, 3.4);
    const w = E(a, b, [-520, 518]);
    stone(w, 0, w.L, 0, 3.0); coping(w, -0.05, w.L + 0.05, 3.0, -0.5, 0.05);
    const r = E(b, a, [-480, 518]); stone(r, 0, r.L, 0, 3.0, [], 0.45);
    const ends = [E(a, at(w, 0, -0.45), [a[0] - (b[0] - a[0]), a[1] - (b[1] - a[1])]), E(b, at(w, w.L, -0.45), [b[0] + (b[0] - a[0]), b[1] + (b[1] - a[1])])];
    for (const x of ends) fq(Sm, x, 0, x.L, 0, 3.0, 0, C.lime);
    // the areaway behind it: dark paving and a guard rail along the building
    const A = [at(e, 3.6, 0.1), at(e, e.L, 0.1), at(w, w.L, -0.5), at(w, 0, -0.5)];
    prism(Sm, A, 0, 0.03, '#77756f');
    kit.collidePoly([a, b, at(w, w.L, -0.45), at(w, 0, -0.45)], 3.0);
  }

  // ================================================================ the big roof
  const fdir = (() => { const dx = Q.F33[0] - Q.F32[0], dz = Q.F33[1] - Q.F32[1], L = Math.hypot(dx, dz); return [dx / L, dz / L]; })();
  const facX = (z) => Q.F32[0] + (z - Q.F32[1]) / fdir[1] * fdir[0];            // east (diagonal) front's x at z
  const ROV = 4.0;                                                              // overhang past the east front
  const reX = (z) => facX(z) + ROV / fdir[1];                                   // the roof's east edge
  const RF = [[RXW, RZN], [reX(RZN), RZN], [reX(RZS), RZS], [RXW, RZS]];
  {
    const T = RF.map(([x, z]) => [x, yT(z), z]), U = RF.map(([x, z]) => [x, yU(z), z]);
    quad(Sm, T[0], T[1], T[2], T[3], [0, 1, 0], C.memb);
    quad(Mt, U[0], U[1], U[2], U[3], [0, -1, 0], C.soffit);
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4, mx = (RF[i][0] + RF[j][0]) / 2 + 450, mz = (RF[i][1] + RF[j][1]) / 2 - 506;
      quad(Mt, T[i], T[j], U[j], U[i], [mx, 0, mz], C.white);
      // a slim upstand at the edge (the membrane's metal edge trim)
      const k = 0.06;
      quad(Mt, [T[i][0], T[i][1] + k, T[i][2]], [T[j][0], T[j][1] + k, T[j][2]], T[j], T[i], [mx, 0, mz], C.white);
    }
    // soffit slats: linear metal running down the slope, on the overhangs and the visible soffit
    for (let x = RXW + 0.3; x < reX(RZS) + 3; x += 0.6) {
      const z0 = RZN + 0.15, z1 = RZS - 0.15;
      if (x > reX(z0) - 0.15) continue;
      const zz1 = x > reX(z1) ? z0 + (z1 - z0) * (reX(z0) - x) / (reX(z0) - reX(z1)) - 0.1 : z1;
      quad(Mt, [x - 0.02, yU(z0) - 0.012, z0], [x + 0.02, yU(z0) - 0.012, z0], [x + 0.02, yU(zz1) - 0.012, zz1], [x - 0.02, yU(zz1) - 0.012, zz1], [0, -1, 0], C.slat);
    }
    // solar panels: two groups of three strips on the high, south-facing part (as in the aerial)
    const sy = (z) => yT(z) + 0.18;
    for (const [x0, x1] of [[-482.5, -457.5], [-455.5, -430.5]]) for (const zc of [495.6, 499.4, 503.2]) {
      const z0 = zc - 0.95, z1 = zc + 0.95;
      quad(Mt, [x0, sy(z0), z0], [x1, sy(z0), z0], [x1, sy(z1), z1], [x0, sy(z1), z1], [0, 1, 0], C.solar);
      for (let x = x0; x < x1 - 0.5; x += 1.0) quad(Mt, [x, sy(z0) + 0.01, z0], [x + 0.03, sy(z0) + 0.01, z0], [x + 0.03, sy(z1) + 0.01, z1], [x, sy(z1) + 0.01, z1], [0, 1, 0], C.solarF);
      beam(Mt, [x0, sy(z0) - 0.08, z0], [x1, sy(z0) - 0.08, z0], 0.1, 0.16, C.solarF);
      beam(Mt, [x0, sy(z1) - 0.08, z1], [x1, sy(z1) - 0.08, z1], 0.1, 0.16, C.solarF);
    }
    // round skylight drums over the central public axis: white cans with clear domes
    const drums = [];
    for (let i = 0; i < 10; i++) drums.push([-477.5 + i * 3.7, 509.4], [-475.6 + i * 3.7, 512.3]);
    for (const [x, z] of drums) {
      if (x > -441) continue;
      const y0 = yT(z) - 0.05;
      geo(Mt, new THREE.CylinderGeometry(0.72, 0.72, 1.05, 12, 1, true).translate(x, y0 + 0.52, z), C.white);
      geo(Mt, new THREE.CylinderGeometry(0.8, 0.8, 0.08, 12).translate(x, y0 + 1.07, z), C.white);
      geo(Gl, new THREE.SphereGeometry(0.66, 12, 3, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.42, 1).translate(x, y0 + 1.1, z), C.sky);
    }
    // a roof hatch and a small mechanical curb near the high edge
    bx(Mt, -446.5, -444.9, yT(497) - 0.1, yT(497) + 0.5, 496.2, 497.8, C.membD);
  }

  // ================================================================ the hall's glass: west entrance, east front, clerestories
  const under = (p) => yU(p[1]);
  { // Fourth Street entrance: tall glass between the stone returns, under the roof's lifted west edge
    const e = E(Q.W25, Q.W19, [-520, 506]);
    curtain(e, 0, e.L, lvl(0.02), (p) => under(p) - 0.02, { step: 1.48, tr: [3.6, 6.2] });
    // a glass vestibule with two pairs of doors, under a thin white canopy
    const v = E(Q.W23, Q.W21, [-520, 505]);
    const vb = (p) => 3.55;
    curtain(v, 0, v.L, lvl(0.02), vb, { step: 1.39, tr: [2.45] });
    for (const [a, b] of [[Q.W24, Q.W23], [Q.W21, Q.W20]]) { const s = E(a, b, [-489, 505.5 + (a[1] - 505.5) * 3]); curtain(s, 0, s.L, lvl(0.02), vb, { step: 1.7, tr: [2.45] }); }
    eb(Mt, v, -0.15, v.L + 0.15, 3.55, 3.85, -1.7, 0.15, C.white);
    for (const uc of [1.25, v.L - 1.25]) {
      eb(Mt, v, uc - 0.92, uc + 0.92, 0.02, 2.4, 0.02, 0.08, C.door);
      fq(Gl, v, uc - 0.85, uc - 0.04, 0.12, 2.3, 0.09, C.glassN); fq(Gl, v, uc + 0.04, uc + 0.85, 0.12, 2.3, 0.09, C.glassN);
      for (const s of [-1, 1]) eb(Mt, v, uc + s * 0.3 - 0.02, uc + s * 0.3 + 0.02, 0.9, 1.9, 0.1, 0.16, C.alu);
    }
    // the canopy: a thin white plate on two slim hangers, well above the doors
    const c0 = at(v, -1.1, 0), c1 = at(v, v.L + 1.1, 0);
    const cv = E(c0, c1, [-520, 505]);
    eb(Mt, cv, 0, cv.L, 5.05, 5.3, -1.7, 2.6, C.white);
    for (const u of [0.6, cv.L - 0.6]) beam(Mt, P(cv, u, 5.3, 2.3), P(cv, u, yU(at(cv, u, 0)[1]) - 0.1, -1.6), 0.05, 0.05, C.alu);
    // entrance landing, a step, and the walk out to the street
    const land = [at(v, -1.4, -0.2), at(v, v.L + 1.4, -0.2), at(v, v.L + 1.4, 6.2), at(v, -1.4, 6.2)];
    prism(Sm, land, 0, 0.14, C.paveL);
    prism(Sm, [at(v, 0.2, 6.2), at(v, v.L - 0.2, 6.2), at(v, v.L - 0.2, 22.5), at(v, 0.2, 22.5)], 0, GROUND.over, C.conc);
    // the monument sign on the lawn: a dark slab on a plinth
    const ms = at(v, -3.6, 10.5);
    bx(Sm, ms[0] - 0.7, ms[0] + 0.7, 0, 0.25, ms[1] - 0.3, ms[1] + 0.3, C.curb);
    bx(Mt, ms[0] - 0.12, ms[0] + 0.12, 0.25, 2.25, ms[1] - 0.55, ms[1] + 0.55, '#3b3e40');
    bx(Mt, ms[0] - 0.13, ms[0] + 0.13, 1.55, 2.0, ms[1] - 0.45, ms[1] + 0.45, '#5d6062');
    kit.collideBox(ms[0], ms[1], 0.4, 1.2, 0, 2.2);
  }
  { // east front on the plaza, on the diagonal: full-height glass from the terrace to the roof
    const top = (p) => under(p) - 0.02;
    const e = E([facX(WZ0), WZ0], Q.F34, [-400, 508]);
    const uBox = (Q.N31[1] - WZ0) / fdir[1];
    const uW = (WZ1 - WZ0) / fdir[1];
    // above the glass box: a triangle of glass under the wedge, then glass down onto the box roof
    curtain(e, uW, uBox, lvl(XB1), top, { step: 1.45, tr: [7.4] });
    tri(Gl, P(e, 0, yU(WZ0) - 0.02), P(e, uW, WY1), P(e, uW, yU(WZ1) - 0.02), N3(e), C.glass);
    curtain(e, uBox, e.L, lvl(PLZ), top, { step: 1.5, tr: [3.0, 4.4, 6.4] });
    eb(Sm, e, (512.6 - WZ0) / fdir[1], e.L, 0, PLZ, -0.3, 0.05, C.conc);
    // the mezzanine's white slab edge seen through the glass
    eb(Mt, e, uBox, e.L - 0.5, 4.45, 4.85, -1.6, -1.2, C.white);
    // the white round columns of the hall behind the glass
    for (let u = uBox + 2.4; u < e.L; u += 5.6) { const p = at(e, u, -2.2); geo(Mt, kit.cyl(0.24, 0.24, yU(p[1]) - PLZ, p[0], PLZ, p[1], 10, true), C.white); }
  }
  { // north clerestory wedge: glass sloping from the roof's underside down onto a curb on the north block
    const x0 = Q.W25[0] + 0.05, x1 = facX(WZ0), x2 = facX(WZ1);
    quad(Gl, [x0, yU(WZ0) - 0.02, WZ0], [x1, yU(WZ0) - 0.02, WZ0], [x2, WY1, WZ1], [x0, WY1, WZ1], [0, 0.4, -1], C.glassN);
    for (let x = x0; x <= x1 + 0.01; x += 1.8) { const xb = Math.min(x, x2); beam(Mt, [x, yU(WZ0) - 0.05, WZ0 + 0.03], [xb, WY1 + 0.02, WZ1 + 0.03], 0.06, 0.12, C.alu); }
    beam(Mt, [x0, WY1 + 0.04, WZ1], [x2, WY1 + 0.04, WZ1], 0.1, 0.1, C.alu);
    // white fins down the wedge's ends: from the east the roof reads as a prow that drops steeply to the north
    for (const [xt, xb] of [[x1, x2], [x0, x0]]) beam(Mt, [xt, yU(WZ0) + 0.05, WZ0 - 0.05], [xb, WY1 - 0.05, WZ1 + 0.05], 0.22, 0.12, C.white);
    // west end: a stone triangle above the north-west volume, glass beyond it
    tri(Sm, [x0, NWT, WZ0], [x0, yU(WZ0), WZ0], [x0, NWT, WZ1], [-1, 0, 0], C.limeB);
  }
  { // south clerestory band between the south wing roof and the big roof's low edge
    const zc = RZS - 1.0;
    const e = E([Q.S10[0], zc], [facX(zc), zc], [-450, 530]);
    curtain(e, 0, e.L, lvl(SR1), (p) => under(p) - 0.02, { step: 1.6, md: 0.1, col: C.glassL });
  }

  // ================================================================ north glass box (north-east corner, on the plaza)
  {
    const xw = Q.N29[0], xe = Q.N30[0], zn = Q.N30[1], zs = Q.N31[1];
    // east face: glass in three tall rows over a low base, the second row filled with graphic panels
    const e = E([xe, zs], [xe, zn], [-400, 495]);
    curtain(e, 0, e.L, lvl(0.25), lvl(XB0), { step: 1.51, tr: [1.0, 2.25, 4.35], md: 0.18 });
    const PAN = ['#d77f86', '#cf6d78', '#d99a8c', '#d3a46f', '#cf9b76', '#c97a7f'];
    for (let i = 0; i < 6; i++) { const a = i * e.L / 6 + 0.05, b = (i + 1) * e.L / 6 - 0.05; fq(Gl, e, a, b, 1.04, 2.21, 0.03, PAN[i]); fq(Gl, e, a + 0.25, b - 0.25, 1.25, 2.0, 0.035, shade(PAN[i], 0.55)); }
    eb(Mt, e, -0.4, e.L + 0.4, 0.0, 0.25, -0.1, 0.25, C.aluD);
    // diagonal braces of the steel frame inside
    for (const [a, b] of [[0.2, 3.1], [e.L - 0.2, e.L - 3.1]]) beam(Mt, P(e, a, 0.3, -0.6), P(e, b, XB0 - 0.1, -0.6), 0.16, 0.16, C.white);
    // south face onto the plaza: glass
    const s = E([xw + 15.6, zs], [xe, zs], [-415, 510]);
    curtain(s, 0, s.L, lvl(0.25), lvl(XB0), { step: 1.4, tr: [1.0, 2.25, 4.35] });
    // north face: white metal panels with fine joints, a single door
    const n = E([xw, zn], [xe, zn], [-430, 480]);
    fq(Mt, n, 0, n.L, 0, XB0, 0.0, C.white);
    for (let u = 1.2; u < n.L; u += 1.2) eb(Mt, n, u - 0.012, u + 0.012, 0, XB0, -0.01, 0.012, '#c7cbcc');
    for (const y of [1.6, 3.2, 4.8]) eb(Mt, n, 0, n.L, y - 0.012, y + 0.012, -0.01, 0.012, '#c7cbcc');
    eb(Mt, n, n.L - 4.4, n.L - 3.3, 0, 2.3, 0.0, 0.04, '#b9bec0');
    // roof plate: thin white fascia, overhanging east and south
    const rp = [[xw - 0.4, zn - 0.8], [xe + 1.6, zn - 0.8], [xe + 1.6, zs + 1.0], [xw - 0.4, zs + 1.0]];
    prism(Mt, rp, XB0, XB1, C.white);
    prism(Sm, kit.offset(rp, -0.25), XB1, XB1 + 0.02, C.memb);
    quad(Mt, [xw, XB0 - 0.01, zn - 0.75], [xe + 1.55, XB0 - 0.01, zn - 0.75], [xe + 1.55, XB0 - 0.01, zs + 0.95], [xw, XB0 - 0.01, zs + 0.95], [0, -1, 0], C.soffit);
    kit.collideBox((xw + xe) / 2, (zn + zs) / 2, xe - xw, zs - zn, 0, XB1);
  }

  // ================================================================ projecting glass bay, doors and the "SCD" sign
  {
    const zc = 505.4, half = 4.2, D = 5.0;
    const f0 = [facX(zc - half * fdir[1]), zc - half * fdir[1]], f1 = [facX(zc + half * fdir[1]), zc + half * fdir[1]];
    const fe = E(f0, f1, [-400, zc]);
    const c0 = at(fe, 0, D), c1 = at(fe, fe.L, D);
    const BT = 4.75;
    const fr = E(c0, c1, [-400, zc]);
    curtain(fr, 0, fr.L, lvl(PLZ), lvl(BT), { step: 1.4, tr: [PLZ + 2.6] });
    const sN = E(f0, c0, [-415, 490]), sS = E(c1, f1, [-420, 530]);
    curtain(sN, 0, sN.L, lvl(PLZ), lvl(BT), { step: 1.25, tr: [PLZ + 2.6] });
    // the south side: dark panel with the yellow SCD letters, glass beyond
    fq(Mt, sS, 0, 2.6, PLZ, BT, 0.02, C.dark);
    curtain(sS, 2.6, sS.L, lvl(PLZ), lvl(BT), { step: 1.2, tr: [PLZ + 2.6] });
    const L = (u0, u1, y0, y1) => eb(Mt, sS, u0, u1, y0, y1, 0.02, 0.09, C.yellow);
    const ly = 2.7, lh = 0.62, st = 0.11, u = 0.35;
    // S
    L(u, u + 0.42, ly + lh - st, ly + lh); L(u, u + st, ly + lh / 2, ly + lh); L(u, u + 0.42, ly + lh / 2 - st / 2, ly + lh / 2 + st / 2); L(u + 0.42 - st, u + 0.42, ly, ly + lh / 2); L(u, u + 0.42, ly, ly + st);
    // C
    L(u + 0.58, u + 1.0, ly + lh - st, ly + lh); L(u + 0.58, u + 0.58 + st, ly, ly + lh); L(u + 0.58, u + 1.0, ly, ly + st);
    // D
    L(u + 1.16, u + 1.16 + st, ly, ly + lh); L(u + 1.16, u + 1.5, ly + lh - st, ly + lh); L(u + 1.16, u + 1.5, ly, ly + st); L(u + 1.5, u + 1.5 + st, ly + st * 0.6, ly + lh - st * 0.6);
    // roof: a thin plate tilting up toward its outer edge, with a warm wood soffit and white fascia
    const OV = 2.4, SO = 1.0;
    const r0 = at(fe, -SO, -0.2), r1 = at(fe, fe.L + SO, -0.2), r2 = at(fe, fe.L + SO, D + OV), r3 = at(fe, -SO, D + OV);
    const yI = BT + 0.05, yO = BT + 0.6, th = 0.28;
    const RB = [[r0, yI], [r1, yI], [r2, yO], [r3, yO]].map(([p, y]) => [p[0], y, p[1]]);
    const RTp = RB.map((p) => [p[0], p[1] + th, p[2]]);
    quad(Sm, RB[0], RB[1], RB[2], RB[3], [0, -1, 0], C.wood);
    for (let k = 1; k < 9; k++) { const t0 = k / 9; const a = [RB[0][0] + (RB[3][0] - RB[0][0]) * t0, RB[0][1] + (RB[3][1] - RB[0][1]) * t0 - 0.006, RB[0][2] + (RB[3][2] - RB[0][2]) * t0], b = [RB[1][0] + (RB[2][0] - RB[1][0]) * t0, RB[1][1] + (RB[2][1] - RB[1][1]) * t0 - 0.006, RB[1][2] + (RB[2][2] - RB[1][2]) * t0]; beam(Sm, a, b, 0.03, 0.01, C.woodD); }
    quad(Sm, RTp[0], RTp[1], RTp[2], RTp[3], [0, 1, 0], C.memb);
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; const c = [(RB[i][0] + RB[j][0]) / 2 - (fe.a[0] + fe.b[0]) / 2 - fe.n[0] * 2.5, 0, (RB[i][2] + RB[j][2]) / 2 - (fe.a[1] + fe.b[1]) / 2 - fe.n[1] * 2.5]; quad(Mt, RB[i], RB[j], RTp[j], RTp[i], c, C.white); }
    kit.collidePoly([f0, f1, c1, c0], BT);
    // main doors south of the bay: two pairs in a heavier frame under a small white canopy
    const dz = zc + half * fdir[1] + 2.1;
    const de = E([facX(dz - 2.0), dz - 2.0], [facX(dz + 2.0), dz + 2.0], [-400, dz]);
    for (const uc of [1.0, 3.0]) {
      eb(Mt, de, uc - 0.95, uc + 0.95, PLZ, PLZ + 2.5, 0.02, 0.2, C.alu);
      fq(Gl, de, uc - 0.86, uc - 0.04, PLZ + 0.1, PLZ + 2.4, 0.21, C.glassN); fq(Gl, de, uc + 0.04, uc + 0.86, PLZ + 0.1, PLZ + 2.4, 0.21, C.glassN);
      for (const s of [-1, 1]) eb(Mt, de, uc + s * 0.35 - 0.02, uc + s * 0.35 + 0.02, PLZ + 0.9, PLZ + 2.0, 0.21, 0.27, C.aluD);
    }
    eb(Mt, de, -0.6, de.L + 0.6, PLZ + 3.25, PLZ + 3.45, 0.0, 2.1, C.white);
  }

  // ================================================================ south wing
  const SWF = [Q.F34, Q.E0, Q.SE, Q.S2, Q.S3, Q.S4, Q.S5, Q.S6, Q.S7, Q.S8, Q.S9, Q.S10];
  {
    const inside = [-440, 523];
    const outOf = (a, b) => { const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; return [m[0] + (m[0] - inside[0]) * 2, m[1] + (m[1] - inside[1]) * 2]; };
    const TR = [FS + 0.95, FS + 2.75];
    // north face onto the plaza: glass down to a low curb; the floor inside is a metre up
    { const e = E(Q.F34, Q.E0, [-415, 505]);
      eb(Sm, e, 0, e.L, 0, 0.55, -0.2, 0.05, C.conc);
      curtain(e, 0.2, e.L, lvl(0.55), lvl(SR0), { step: 1.52, tr: [FS, FS + 0.95 + 0.6, FS + 2.75] }); }
    // east end, cut on the diagonal toward the green; the south face behind the birch grove
    for (const [a, b] of [[Q.E0, Q.SE], [Q.SE, Q.S2], [Q.S6, Q.S7], [Q.S7, Q.S8], [Q.S8, Q.S9]]) {
      const e = E(a, b, outOf(a, b));
      curtain(e, 0, e.L, lvl(FS), lvl(SR0), { step: 1.5, tr: TR });
      clerestory(e, 0.15, e.L - 0.15);
    }
    // the recessed exit on the south face, in stone reveals with a dark door
    { const e = E(Q.S2, Q.S3, [-432, 540]); curtain(e, 0, e.L, lvl(FS), lvl(SR0), { step: 1.5, tr: TR }); eb(Sm, e, 0, e.L, 0, FS, -0.3, 0.02, C.lime); }
    for (const [a, b] of [[Q.S3, Q.S4], [Q.S5, Q.S6]]) { const e = E(a, b, [-436.6, 530]);   // (they face each other across it)
      stone(e, 0, e.L, 0, SR0); }
    { const e = E(Q.S4, Q.S5, [-436.4, 540]); stone(e, 0, e.L, 0, SR0, [[0.5, e.L - 0.5, 0.0, 2.6]]);
      eb(Mt, e, 0.62, e.L - 0.62, 0, 2.45, -0.21, -0.17, C.door); }
    { const e = E(Q.S9, Q.S10, [-480, 528]); stone(e, 0, e.L, 0, SR0); }
    // the roof: a deep flat overhang with a thin white fascia, slatted soffit and a pale membrane with a raised panel
    const RS = kit.offset([[Q.S9[0], 517.6], Q.F34, Q.E0, Q.SE, Q.S2, Q.S7, Q.S8, Q.S9], 3.3);
    prism(Mt, RS, SR0, SR1, C.white);
    prism(Sm, kit.offset(RS, -0.12), SR1, SR1 + 0.03, C.memb);
    prism(Sm, kit.offset(RS, -3.4), SR1 + 0.03, SR1 + 0.22, C.membD);
    prism(Sm, kit.offset(RS, -3.6), SR1 + 0.22, SR1 + 0.24, C.memb);
    // soffit slats, perpendicular to each exposed edge
    const edges = [[Q.F34, Q.E0, [-415, 505]], [Q.E0, Q.SE, [-390, 535]], [Q.SE, Q.S2, [-420, 545]], [Q.S2, Q.S7, [-438, 545]], [Q.S7, Q.S8, [-455, 545]], [Q.S8, Q.S9, [-468, 545]]];
    for (const [a, b, out] of edges) {
      const e = E(a, b, out);
      for (let u = 0.3; u < e.L - 0.2; u += 0.55) quad(Mt, P(e, u - 0.02, SR0 - 0.012, 0.15), P(e, u + 0.02, SR0 - 0.012, 0.15), P(e, u + 0.02, SR0 - 0.012, 3.15), P(e, u - 0.02, SR0 - 0.012, 3.15), [0, -1, 0], C.slat);
    }
    bx(Mt, -452, -450.6, SR1 + 0.2, SR1 + 0.75, 522.4, 523.8, C.membD);   // roof hatch
    // planting bed along the plaza face, with a few boulders
    { const e = E(Q.F34, Q.E0, [-415, 505]);
      prism(Sm, [at(e, 1.5, 0.1), at(e, e.L + 1.5, 0.1), at(e, e.L + 0.4, 3.0), at(e, 1.5, 2.0)], 0, 0.06, C.soil);
      for (let i = 0; i < 19; i++) { const u = 2.2 + i * (e.L - 1.8) / 19 + rnd() * 0.6, o = 0.6 + rnd() * 1.4, q = at(e, u, o), r = rnd(); kit.shrub(q[0], 0.05, q[1], 0.7 + r * 0.35, 1.1 + r * 0.5, i % 3 ? [0.92, 1.0, 0.88] : [1.02, 1.06, 0.86]); }
      for (const [u, o, r] of [[5.5, 1.7, 0.55], [12.4, 1.1, 0.7], [19.8, 2.0, 0.5], [26.0, 1.5, 0.62]]) rock(at(e, u, o), r); }
  }
  kit.collidePoly(R, 9.8);
  // inside: polished concrete floors, the south wing's raised floor, and the hall's warm wood ceiling
  prism(Sm, R, 0, 0.04, '#b4b2ac');
  prism(Sm, kit.offset([[Q.S9[0], 517.6], Q.F34, Q.E0, Q.SE, Q.S2, Q.S7, Q.S8, Q.S9], -0.1), FS - 0.25, FS, '#b9b6ae');
  { const xa = Q.W25[0] + 0.05, z0 = WZ1, z1 = RZS - 1.0;
    quad(Sm, [xa, yU(z0) - 0.05, z0], [facX(z0) - 0.05, yU(z0) - 0.05, z0], [facX(z1) - 0.05, yU(z1) - 0.05, z1], [xa, yU(z1) - 0.05, z1], [0, -1, 0], C.wood); }

  // ================================================================ boulders (in the smooth bucket; the shrubs are kit.shrub)
  function rock(p, r) {
    const g = new THREE.DodecahedronGeometry(r, 0), pos = g.attributes.position;
    for (let i = 0; i < pos.count; i++) pos.setXYZ(i, p[0] + pos.getX(i) * (1 + 0.25 * Math.sin(i * 1.7)), Math.max(0, r * 0.55 + pos.getY(i) * 0.75), p[1] + pos.getZ(i) * 1.15);
    geo(Sm, g, rnd() < 0.5 ? C.rock : C.rock2);
  }

  // ================================================================ the plaza: a paver terrace three steps up from the green
  {
    const zN = Q.F32[1] + 0.1, zS = 512.6, xE = -404.6, xBox = Q.N30[0] + 0.15;
    const ringP = (e) => {
      const pts = [[facX(zN), zN], [xBox, zN], [xBox, zN - e], [xE + e, zN - e], [xE + e, zS + e * 0.6], [facX(zS + e * 0.6), zS + e * 0.6]];
      return pts.filter((p, i) => i === 0 || Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]) > 0.01);
    };
    for (let k = 0; k < 3; k++) {
      const e = (2 - k) * 1.5, top = 0.15 * (k + 1);
      prism(Sm, ringP(e), 0, top, k === 2 ? C.pave : C.conc);
      // a pale nosing strip on each step (the LED line under it reads as a thin light edge)
      const r = ringP(e);
      for (let i = 2; i < r.length - 1; i++) seg(Mt, r[i], r[i + 1], top - 0.05, top - 0.01, 0.03, '#efe8d6', -0.03);
    }
    // paver joints across the terrace
    const zf = (x) => Q.F32[1] + (x - Q.F32[0]) * fdir[1] / fdir[0];
    for (let x = xE - 1.2; x > facX(zS) + 0.5; x -= 1.2) { const za = Math.max(zN + 0.1, zf(x) + 0.3); if (za < zS - 0.3) quad(Sm, [x, PLZ + 0.004, za], [x + 0.03, PLZ + 0.004, za], [x + 0.03, PLZ + 0.004, zS - 0.1], [x, PLZ + 0.004, zS - 0.1], [0, 1, 0], '#999589'); }
    for (let z = zN + 1.2; z < zS; z += 1.2) quad(Sm, [facX(z) + 0.3, PLZ + 0.004, z], [xE - 0.1, PLZ + 0.004, z], [xE - 0.1, PLZ + 0.004, z + 0.03], [facX(z) + 0.3, PLZ + 0.004, z + 0.03], [0, 1, 0], '#999589');
    // stair rails down the north steps, toward the walk past the glass box
    for (const x of [-414.6, -410.4]) for (const s of [-0.6, 0.6]) {
      rod(Mt, [x + s, PLZ + 1.0, zN + 0.3], [x + s, 1.0, zN - 3.4], 0.025, C.alu);
      rod(Mt, [x + s, PLZ, zN + 0.3], [x + s, PLZ + 1.0, zN + 0.3], 0.025, C.alu);
      rod(Mt, [x + s, 0, zN - 3.4], [x + s, 1.0, zN - 3.4], 0.025, C.alu);
    }
    // café tables with two chairs each, in bright colours
    const TC = ['#f0c419', '#2f8fd2', '#e34b3b', '#3fb27f', '#f08a24', '#8a5cc8', '#e8508e', '#2fb3c8'];
    const spots = [[-417.5, 503.3], [-413.0, 504.6], [-418.6, 508.4], [-410.0, 509.2], [-414.3, 510.9], [-407.2, 503.0], [-421.0, 511.4], [-406.0, 507.4]];
    spots.forEach(([x, z], i) => {
      const c = TC[i % TC.length], y = PLZ;
      bx(Mt, x - 0.35, x + 0.35, y + 0.72, y + 0.76, z - 0.35, z + 0.35, c);
      bx(Mt, x - 0.03, x + 0.03, y, y + 0.72, z - 0.03, z + 0.03, C.dark);
      for (const s of [-1, 1]) {
        const cx = x + s * 0.62, c2 = TC[(i + 3 + (s > 0 ? 1 : 0)) % TC.length];
        bx(Mt, cx - 0.22, cx + 0.22, y + 0.44, y + 0.48, z - 0.22, z + 0.22, c2);
        bx(Mt, cx + s * 0.2 - 0.02, cx + s * 0.2 + 0.02, y + 0.48, y + 0.9, z - 0.22, z + 0.22, c2);
        for (const dx of [-0.18, 0.18]) for (const dz of [-0.18, 0.18]) bx(Mt, cx + dx - 0.015, cx + dx + 0.015, y, y + 0.44, z + dz - 0.015, z + dz + 0.015, c2);
      }
    });
    // the walk along the glass box's east face and out to the paths on the green
    prism(Sm, [[Q.N30[0] + 0.3, 486.0], [Q.N30[0] + 4.2, 486.0], [Q.N30[0] + 4.2, zN - 3.2], [Q.N30[0] + 0.3, zN - 3.2]], 0, 0.04, C.conc);
  }

  // ================================================================ bollard lights along the walks
  {
    const pts = [];
    const line = (a, b, n) => { for (let i = 0; i <= n; i++) pts.push([a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n]); };
    line([-425.0, 514.6], [-397.5, 521.0], 6);          // along the south wing's planting bed
    line([-398.3, 495.0], [-398.3, 516.4], 4);          // east foot of the terrace steps
    line([-415.4, 487.2], [-415.4, 495.4], 2);          // the walk past the glass box
    line([-497.5, 502.0], [-510.5, 502.0], 3);          // Fourth Street walk, both sides
    line([-497.5, 508.9], [-510.5, 508.9], 3);
    for (const [x, z] of pts) {
      geo(Mt, kit.cyl(0.1, 0.1, 0.95, x, 0, z, 8, false), C.bollard);
      geo(Mt, kit.cyl(0.095, 0.095, 0.1, x, 0.78, z, 8, true), C.lamp); kit.lamp(x, 0.83, z, 0.16, 7);
    }
  }

  // ================================================================ bike racks on the north walk, by Huff Hall
  for (let i = 0; i < 9; i++) {
    const x = -497 + i * 1.1, z = 485.6;
    rod(Mt, [x, 0, z - 0.4], [x, 0.8, z - 0.4], 0.025, C.aluD); rod(Mt, [x, 0, z + 0.4], [x, 0.8, z + 0.4], 0.025, C.aluD);
    rod(Mt, [x, 0.8, z - 0.4], [x, 0.8, z + 0.4], 0.025, C.aluD);
  }

  // ================================================================ trees: three old Austrian pines, the birch grove
  for (const [x, z, h] of [[-506.4, 518.2, 18.5], [-505.0, 522.6, 19.5], [-506.0, 529.4, 18.0]]) kit.tree(x, 0, z, h, 'conifer');
  const birches = [[-478, 533.2], [-471, 535.4], [-465, 532.6], [-458, 535.0], [-451, 532.4], [-444, 534.6], [-437, 536.6],
    [-426, 537.0], [-419, 538.6], [-412, 539.6], [-404, 538.0], [-397, 533.0], [-393, 528.6], [-461, 549.0], [-447, 548.4], [-433, 548.8], [-419, 547.6]];
  for (const [x, z] of birches) kit.tree(x, 0, z, 4.6 + rnd() * 1.6, 'orn');
  kit.tree(-417.8, 0, 485.2, 7.0, 'orn'); kit.tree(-411.5, 0, 487.0, 6.5, 'orn');

  // ================================================================ materials and meshes (3 draw calls)
  const fin = (M) => {
    if (M.t.length) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(M.t, 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(M.c, 3));
      g.computeVertexNormals(); M.g.push(g);
    }
    for (const g of M.g) if (!g.attributes.normal) g.computeVertexNormals();
    return M.g;
  };
  const smooth = kit.material({ color: '#ffffff', kind: 2, rough: 0.86, vertexColors: true });
  const glass = kit.material({ color: '#ffffff', kind: 4, vertexColors: true });
  const metal = kit.material({ color: '#ffffff', kind: 5, rough: 0.5, metal: 0.3, vertexColors: true });
  group.add(kit.merge(fin(Sm), smooth), kit.merge(fin(Gl), glass), kit.merge(fin(Mt), metal));
  return { object: group };
}
