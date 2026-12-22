// Everitt Laboratory, on the north side of Green Street east of Wright Street, with the Boneyard Creek at its back.
// Long the Electrical Engineering Building; named for Dean William L. Everitt. A plain four-storey red-brick block
// with a flat roof, modelled from photos taken across the stone-terraced creek north-east of it:
//  - a very regular grid of tall steel windows (white frames: a centre mullion, a meeting rail and a bar; some shades
//    drawn), stone sills, small limestone keystones over the second- and third-floor windows, a limestone belt course
//    over the ground-floor windows, a limestone water table and a thin grey coping on the parapet;
//  - the Green Street block projects slightly beyond the rear block on the east and west, its corners marked by
//    full-height limestone strips; on its ends the second and third floors share tall stair-hall windows;
//  - north front: two wings, the upper floors between them set back over a one-storey annex (a blue canopy over its
//    door, two exhaust stacks running up the wall), and a black steel fire escape zig-zagging down the east wing,
//    with doors onto its landings;
//  - on the roof: a big dish antenna behind a brick pier near the east edge (from the creek only its ribbed back
//    shows above the pier), a grey mechanical box in a light steel lattice frame behind the north-east corner, a mast.
// The Green Street front (not in the photos) follows the same window grid with a limestone entrance frontispiece
// and steps on the centre path; the Wright Street front mirrors the east one.
// Local frame: x east, z south; the OSM outline is turned ~0.6 deg, so the group is rotated.
export const meta = { name: 'Everitt Laboratory', osm: ['w52158249'] };

export function build(kit) {
  const { THREE } = kit;
  const V3 = THREE.Vector3, V2 = THREE.Vector2;
  const PHI = 0.0112, OX = -90.3, OZ = -393.6, cP = Math.cos(PHI), sP = Math.sin(PHI);
  const W = (x, z) => [OX + x * cP + z * sP, OZ - x * sP + z * cP];
  const colBox = (x0, x1, z0, z1, h) => { const [cx, cz] = W((x0 + x1) / 2, (z0 + z1) / 2); kit.collideBox(cx, cz, x1 - x0, z1 - z0, -PHI, h); };

  // ---------------------------------------------------------------- colours (vertex-tinted buckets)
  const C = { brick: '#714c45', brickD: '#66443e', lime: '#a39b8e', band: '#9a9184', cope: '#74726e', white: '#e6e4dd', roof: '#5e5c58',
    blind: '#b3aea4', dish: '#d2d5da', dishB: '#b9bec6', awn: '#2d4a78' };
  const K = { steel: '#1b1c1e', door: '#2a2724', box: '#6d757b', boxD: '#585f64', galv: '#b7bbbe', mast: '#5b5e61', pipe: '#9b9d9d', ac: '#bdbcb5', rib: '#7d838b', mount: '#666b71' };

  // ---------------------------------------------------------------- buckets and low-level helpers
  const mk = (col, vc = true) => ({ g: [], t: {}, col, vc });
  const Bk = mk(C.brick), St = mk(C.lime), Gl = mk('-', false), Mt = mk(K.steel);
  const add = (M, g, col) => { if (M.vc) kit.tint(g, col || M.col); M.g.push(g); return g; };
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const crs = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  function tri(M, a, b, c, hint, col) {
    const k = M.vc ? (col || M.col) : '-', T = M.t[k] || (M.t[k] = []);
    if (hint && dot(crs(sub(b, a), sub(c, a)), hint) < 0) T.push(...a, ...c, ...b); else T.push(...a, ...b, ...c);
  }
  function quad(M, a, b, c, d, hint, col) { tri(M, a, b, c, hint, col); tri(M, a, c, d, hint, col); }
  const bx = (M, x0, x1, y0, y1, z0, z1, col) => add(M, kit.box(x1 - x0, y1 - y0, z1 - z0, (x0 + x1) / 2, y0, (z0 + z1) / 2), col);
  const ext = (M, ring, y0, y1, off, col, holes) => add(M, kit.extrude(off ? kit.offset(ring, off) : ring, y0, y1, holes || []), col);
  // a box from p to q with cross-section a (perpendicular to up) x b (along up)
  function beam(M, p, q, a, b, col, up = [0, 1, 0]) {
    const P = new V3(...p), Q = new V3(...q), L = P.distanceTo(Q);
    const g = new THREE.BoxGeometry(a, b, L);
    g.applyMatrix4(new THREE.Matrix4().lookAt(P, Q, new V3(...up)));
    g.translate((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2); return add(M, g, col);
  }
  // vertical square rod (four sides only)
  function rod(M, x, z, y0, y1, w, col) {
    const h = w / 2;
    quad(M, [x - h, y0, z + h], [x + h, y0, z + h], [x + h, y1, z + h], [x - h, y1, z + h], [0, 0, 1], col);
    quad(M, [x - h, y0, z - h], [x + h, y0, z - h], [x + h, y1, z - h], [x - h, y1, z - h], [0, 0, -1], col);
    quad(M, [x + h, y0, z - h], [x + h, y0, z + h], [x + h, y1, z + h], [x + h, y1, z - h], [1, 0, 0], col);
    quad(M, [x - h, y0, z - h], [x - h, y0, z + h], [x - h, y1, z + h], [x - h, y1, z - h], [-1, 0, 0], col);
  }

  // A facade plane: origin (px,pz) is its left end seen from outside, (nx,nz) the outward normal, u runs along it.
  // P(u, y, dep): dep > 0 is behind the face, dep < 0 in front of it.
  function frame(px, pz, nx, nz) {
    const dx = nz, dz = -nx;
    const m = new THREE.Matrix4().makeBasis(new V3(dx, 0, dz), new V3(0, 1, 0), new V3(nx, 0, nz)).setPosition(px, 0, pz);
    return { m, n: [nx, 0, nz], d: [dx, 0, dz], P: (u, y, dep = 0) => [px + dx * u - nx * dep, y, pz + dz * u - nz * dep] };
  }
  // box in facade space: u0..u1 along, y0..y1 up, depth d0..d1 (inward positive)
  function fbx(M, fr, u0, u1, y0, y1, d0, d1, col) {
    const g = new THREE.BoxGeometry(u1 - u0, y1 - y0, d1 - d0);
    g.translate((u0 + u1) / 2, (y0 + y1) / 2, -(d0 + d1) / 2); g.applyMatrix4(fr.m); return add(M, g, col);
  }
  const fq = (M, fr, u0, u1, y0, y1, dep, col) => quad(M, fr.P(u0, y0, dep), fr.P(u1, y0, dep), fr.P(u1, y1, dep), fr.P(u0, y1, dep), fr.n, col);

  // ---------------------------------------------------------------- plan and levels (local metres, from the photos)
  const XE = 31.95, XW = -32.3, XEF = 32.4, XWF = -32.75;       // rear block east/west faces; Green Street block faces
  const ZN = -23.0, ZS = 22.95, ZF = 7.2, ZR = -19.3;           // north wings, south front, front block's back, set-back face
  const NX0 = -15.35, NX1 = 15.4;                               // set-back (notch) between the north wings
  const GF = 0.77, BASE = 0.75, SW = 1.0;                       // ground floor, water table top, limestone strip width
  const R1 = [1.65, 4.12], BAND = [4.12, 4.77], R2 = [6.6, 9.1], R3 = [10.55, 13.0], R4 = [14.5, 16.95], RT = [6.6, 13.0];
  const DECK = 18.0, PAR = 18.62, COP = 19.0;                   // roof deck, parapet top, coping top
  const LAND = [5.8, 9.6, 13.45];                               // floor levels of floors 2-4 (fire-escape landings)
  const D = 0.25;                                               // window reveal depth

  // ---------------------------------------------------------------- walls and windows
  // brick wall face with openings: brick reveals (stone at the bottom) and glass at depth h.D
  function wall(fr, u0, u1, y0, y1, holes) {
    const sh = new THREE.Shape([new V2(u0, y0), new V2(u1, y0), new V2(u1, y1), new V2(u0, y1)]);
    for (const h of holes) sh.holes.push(new THREE.Path([new V2(h.u0, h.y0), new V2(h.u1, h.y0), new V2(h.u1, h.y1), new V2(h.u0, h.y1)]));
    const g = new THREE.ShapeGeometry(sh); g.applyMatrix4(fr.m); add(Bk, g);
    for (const h of holes) {
      const p = [[h.u0, h.y0], [h.u1, h.y0], [h.u1, h.y1], [h.u0, h.y1]], cu = (h.u0 + h.u1) / 2, cy = (h.y0 + h.y1) / 2, dd = h.D ?? D;
      for (let i = 0; i < 4; i++) {
        const a = p[i], b = p[(i + 1) % 4], mu = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
        const M = h.stone || i === 0 ? St : Bk;
        quad(M, fr.P(a[0], a[1], 0), fr.P(b[0], b[1], 0), fr.P(b[0], b[1], dd), fr.P(a[0], a[1], dd), [fr.d[0] * (cu - mu), cy - my, fr.d[2] * (cu - mu)]);
      }
      if (h.noGlass) continue;
      // some windows have their shades drawn part way down
      const r = Math.sin(fr.P(cu, cy)[0] * 12.9898 + cy * 78.233 + fr.P(cu, cy)[2] * 37.719) * 43758.5453, f = r - Math.floor(r);
      const yb = h.blinds && f < 0.36 ? h.y1 - (h.y1 - h.y0) * (0.25 + f * 1.1) : h.y1;
      fq(Gl, fr, h.u0, h.u1, h.y0, yb, dd);
      if (yb < h.y1) fq(St, fr, h.u0, h.u1, yb, h.y1, dd, C.blind);
    }
  }
  // white steel sash just in front of the glass: border, centre mullion and horizontal bars [fraction, width]
  const BARS = [[0.34, 0.085], [0.67, 0.05]];
  const TBARS = [[0.17, 0.05], [0.34, 0.05], [0.5, 0.16], [0.67, 0.05], [0.84, 0.05]];
  function sash(fr, h, bars = BARS, col = C.white) {
    const d = (h.D ?? D) - 0.035, t = 0.075, q = (a, b, c, e) => fq(St, fr, a, b, c, e, d, col);
    q(h.u0, h.u0 + t, h.y0, h.y1); q(h.u1 - t, h.u1, h.y0, h.y1);
    q(h.u0 + t, h.u1 - t, h.y0, h.y0 + t); q(h.u0 + t, h.u1 - t, h.y1 - t, h.y1);
    const um = (h.u0 + h.u1) / 2; q(um - 0.04, um + 0.04, h.y0 + t, h.y1 - t);
    for (const [f, w] of bars) { const y = h.y0 + (h.y1 - h.y0) * f; q(h.u0 + t, h.u1 - t, y - w / 2, y + w / 2); }
  }
  // stone sill: front, top and ends, 7 cm proud
  function sill(fr, h) {
    const a = h.u0 - 0.1, b = h.u1 + 0.1, y0 = h.y0 - 0.12, y1 = h.y0, p = 0.07;
    fq(St, fr, a, b, y0, y1, -p);
    quad(St, fr.P(a, y1, -p), fr.P(b, y1, -p), fr.P(b, y1, 0), fr.P(a, y1, 0), [0, 1, 0]);
    for (const [u, s] of [[a, -1], [b, 1]]) quad(St, fr.P(u, y0, 0), fr.P(u, y0, -p), fr.P(u, y1, -p), fr.P(u, y1, 0), [fr.d[0] * s, 0, fr.d[2] * s]);
  }
  // a window: opening + sash + sill, a small limestone keystone over the second- and third-floor windows
  function win(fr, holes, u, row, w, o = {}) {
    const h = { u0: u - w / 2, u1: u + w / 2, y0: row[0], y1: row[1], blinds: true };
    holes.push(h); sash(fr, h, o.bars); sill(fr, h);
    if (row === R2 || row === R3) fq(St, fr, u - 0.11, u + 0.11, h.y1 + 0.1, h.y1 + 0.55, -0.035);
    return h;
  }
  // the usual column of four windows
  const column = (fr, holes, u, w, rows = [R1, R2, R3, R4]) => { for (const r of rows) win(fr, holes, u, r, w); };
  // window air-conditioner unit sitting on the sill
  const acUnit = (fr, u, row) => fbx(Mt, fr, u - 0.36, u + 0.36, row[0] + 0.05, row[0] + 0.52, -0.28, D - 0.05, K.ac);

  // east (Engineering Hall side) rear block: eight bays, the photographed front
  const FE = frame(XE, ZF, 1, 0);
  { const holes = [];
    for (let k = 0; k < 8; k++) column(FE, holes, 2.63 + 3.614 * k, 1.8);
    wall(FE, 0, ZF - ZN, -0.3, PAR, holes);
    acUnit(FE, 2.63 + 3.614 * 7, R3); acUnit(FE, 2.63 + 3.614 * 3, R2); }
  // west (Wright Street) rear block, mirroring it
  const FW = frame(XW, ZN, -1, 0);
  { const holes = [];
    for (let k = 0; k < 8; k++) column(FW, holes, 2.27 + 3.614 * k, 1.8);
    wall(FW, 0, ZF - ZN, -0.3, PAR, holes);
    acUnit(FW, 2.27 + 3.614 * 5, R2); }
  // ends of the Green Street block: three bays between limestone strips, tall stair-hall windows on floors 2-3
  for (const fr of [frame(XEF, ZS, 1, 0), frame(XWF, ZF, -1, 0)]) {
    const holes = [];
    for (const u of [4.225, 7.875, 11.525]) {
      win(fr, holes, u, R1, 1.8); win(fr, holes, u, R4, 1.8);
      win(fr, holes, u, RT, 1.8, { bars: TBARS });
    }
    wall(fr, 0, ZS - ZF, -0.3, PAR, holes);
  }
  // Green Street front: seventeen bays, the entrance in the middle one
  const FS = frame(XWF, ZS, 0, 1), UC = (XEF - XWF) / 2;
  { const holes = [];
    for (let k = -8; k <= 8; k++) {
      const u = UC + 3.61 * k;
      column(FS, holes, u, 1.8, k === 0 ? [R2, R3, R4] : [R1, R2, R3, R4]);
    }
    // entrance: a deep stone-lined doorway with bronze doors and a transom
    const dh = { u0: UC - 1.25, u1: UC + 1.25, y0: GF, y1: 3.95, D: 0.55, stone: true };
    holes.push(dh);
    wall(FS, 0, XEF - XWF, -0.3, PAR, holes);
    const dd = 0.51, q = (a, b, c, e) => fq(Mt, FS, a, b, c, e, dd, K.door);
    q(dh.u0, dh.u0 + 0.12, GF, 3.95); q(dh.u1 - 0.12, dh.u1, GF, 3.95); q(UC - 0.06, UC + 0.06, GF, 3.15);
    q(dh.u0 + 0.12, dh.u1 - 0.12, 3.08, 3.22); q(dh.u0 + 0.12, dh.u1 - 0.12, 3.85, 3.95);
    q(dh.u0 + 0.12, UC - 0.06, GF, GF + 0.45); q(UC + 0.06, dh.u1 - 0.12, GF, GF + 0.45);
    for (const s of [-1, 1]) q(UC + s * 0.62 - 0.03, UC + s * 0.62 + 0.03, 3.22, 3.85);
    for (const s of [-1, 1]) fq(Mt, FS, UC + s * 0.22 - 0.02, UC + s * 0.22 + 0.02, 1.6, 2.4, dd - 0.05, '#b9a77a');   // door pulls
    // limestone frontispiece: piers, a plain lintel panel and a cornice cap
    for (const s of [-1, 1]) fbx(St, FS, s < 0 ? UC - 2.35 : UC + 1.25, s < 0 ? UC - 1.25 : UC + 2.35, -0.3, 3.95, -0.32, 0);
    fbx(St, FS, UC - 2.35, UC + 2.35, 3.95, 4.85, -0.32, 0);
    fbx(St, FS, UC - 2.5, UC + 2.5, 4.85, 5.08, -0.45, 0);
    for (const s of [-1, 1]) fbx(St, FS, UC + s * 1.8 - 0.6, UC + s * 1.8 + 0.6, GF, GF + 0.3, -0.4, -0.32);   // pier plinths
    // landing and steps down to the path
    fbx(St, FS, UC - 1.25, UC + 1.25, -0.3, GF, -0.32, 0.55);
    fbx(St, FS, UC - 2.6, UC + 2.6, -0.3, GF, -1.7, -0.32);
    for (let i = 1; i <= 4; i++) fbx(St, FS, UC - 2.6, UC + 2.6, -0.3, GF - 0.154 * i, -1.7 - 0.34 * i, -1.7 - 0.34 * (i - 1));
    colBox(XWF + UC - 2.6, XWF + UC + 2.6, ZS, ZS + 3.1, 0.8);
  }
  // north front: east wing (fire escape), set-back middle over a one-storey annex, west wing
  const FNE = frame(XE, ZN, 0, -1), FR = frame(NX1, ZR, 0, -1), FNW = frame(NX0, ZN, 0, -1), FA = frame(NX1, ZN, 0, -1);
  const NC = (L) => [0, 1, 2, 3, 4, 5].map(j => L / 2 + 2.55 * (j - 2.5));
  { const holes = [], cols = NC(XE - NX1), ud = cols[2];
    cols.forEach((u, j) => column(FNE, holes, u, 1.45, j === 2 ? [R1] : [R1, R2, R3, R4]));
    // doors onto the fire-escape landings
    for (const y of LAND) {
      const h = { u0: ud - 0.55, u1: ud + 0.55, y0: y, y1: y + 2.35 }; holes.push(h);
      sash(FNE, h, [[0.62, 0.07]]);
      fq(Mt, FNE, h.u0 + 0.08, h.u1 - 0.08, y + 0.08, y + 1.4, D - 0.08, '#e4e2db');
    }
    wall(FNE, 0, XE - NX1, -0.3, PAR, holes);
    acUnit(FNE, cols[5], R3); }
  { const holes = [], cols = NC(NX0 - XW);
    cols.forEach((u) => column(FNW, holes, u, 1.45));
    wall(FNW, 0, NX0 - XW, -0.3, PAR, holes);
    acUnit(FNW, cols[1], R4); }
  { const holes = [];
    for (let j = 0; j < 10; j++) column(FR, holes, (NX1 - NX0) / 2 + 2.95 * (j - 4.5), 1.5, [R2, R3, R4]);
    wall(FR, 0, NX1 - NX0, BAND[1], PAR, holes);
    acUnit(FR, (NX1 - NX0) / 2 + 2.95 * -1.5, R4); }
  // returns of the set-back, one window per floor
  for (const fr of [frame(NX1, ZN, -1, 0), frame(NX0, ZR, 1, 0)]) {
    const holes = []; column(fr, holes, (ZR - ZN) / 2, 1.2, [R2, R3, R4]);
    wall(fr, 0, ZR - ZN, BAND[1], PAR, holes);
  }
  // one-storey annex filling the set-back at ground level: wide windows, a door under a blue canvas canopy
  { const holes = [];
    for (const u of [3.2, 7.6, 12.0, 16.4, 25.4]) {
      const h = { u0: u - 1.15, u1: u + 1.15, y0: 1.6, y1: 3.55 }; holes.push(h); sash(FA, h, [[0.5, 0.07]]); sill(FA, h);
    }
    const ud = 20.9, h = { u0: ud - 0.95, u1: ud + 0.95, y0: GF, y1: 3.2 }; holes.push(h);
    sash(FA, h, [[0.55, 0.08]]); fq(Mt, FA, h.u0 + 0.08, h.u1 - 0.08, GF, GF + 1.0, D - 0.08, K.door);
    wall(FA, 0, NX1 - NX0, -0.3, BAND[0], holes);
    fbx(St, FA, 17.4, 24.4, 3.45, 3.62, -1.6, 0, C.awn);
    fbx(St, FA, 17.4, 24.4, 3.2, 3.62, -1.66, -1.6, C.awn);
    for (const s of [-1, 1]) fbx(St, FA, s < 0 ? 17.4 : 24.34, s < 0 ? 17.46 : 24.4, 3.2, 3.45, -1.6, 0, C.awn);
    for (const u of [18.0, 23.8]) beam(Mt, FA.P(u, 4.3, 0), FA.P(u, 3.62, -1.55), 0.04, 0.04);
    fbx(St, FA, ud - 1.2, ud + 1.2, -0.3, GF, -1.0, 0); fbx(St, FA, ud - 1.2, ud + 1.2, -0.3, GF / 2, -1.35, -1.0);   // stoop
    { const [x0, , z0] = FA.P(ud - 1.2, 0, -1.35), [x1] = FA.P(ud + 1.2, 0, 0); colBox(Math.min(x0, x1), Math.max(x0, x1), z0, ZN, 0.8); }
    bx(St, NX0, NX1, BAND[1], BAND[1] + 0.03, ZN + 0.12, ZR, C.roof);
    colBox(NX0, NX1, ZN, ZR, BAND[1]);   // (the map's outline leaves the set-back open)
  }

  // ---------------------------------------------------------------- limestone: water table, belt course, strips, coping
  const ring0 = [[XE, ZN], [XW, ZN], [XW, ZF], [XWF, ZF], [XWF, ZS], [XEF, ZS], [XEF, ZF], [XE, ZF]];
  const ringN = [[XE, ZN], [NX1, ZN], [NX1, ZR], [NX0, ZR], [NX0, ZN], [XW, ZN], [XW, ZF], [XWF, ZF], [XWF, ZS], [XEF, ZS], [XEF, ZF], [XE, ZF]];
  ext(St, ring0, -0.3, BASE, 0.1);
  ext(St, ring0, BAND[0], BAND[1], 0.05, C.band);
  // full-height strips at the corners of the Green Street block (wrapping its short returns)
  bx(St, XEF - SW, XEF + 0.1, BASE, PAR, ZS - SW, ZS + 0.1);
  bx(St, XWF - 0.1, XWF + SW, BASE, PAR, ZS - SW, ZS + 0.1);
  bx(St, XE - 0.3, XEF + 0.1, BASE, PAR, ZF - 0.1, ZF + SW);
  bx(St, XWF - 0.1, XW + 0.3, BASE, PAR, ZF - 0.1, ZF + SW);
  // parapet: inner brick face, thin light coping, roof membrane
  ext(Bk, ringN, DECK - 0.1, PAR - 0.01, -0.1, null, [kit.offset(ringN, -0.42)]);
  ext(St, ringN, PAR, COP, 0.12, C.cope, [kit.offset(ringN, -0.47)]);
  ext(St, ringN, DECK - 0.3, DECK, -0.3, C.roof);

  // ---------------------------------------------------------------- fire escape on the east wing's north face
  // landings step out wider towards the bottom (two, three and four bays), flights zig-zag between them, and a
  // counterweighted drop stair hangs from the lowest one
  {
    const fr = FNE, cols = NC(XE - NX1), dp = -1.2, u1 = cols[3] + 0.85;
    const rodF = (u, d, y0, y1, w) => { const [x, , z] = fr.P(u, 0, d); rod(Mt, x, z, y0, y1, w); };
    [[cols[0] - 0.85, LAND[0]], [cols[1] - 0.85, LAND[1]], [cols[2] - 0.85, LAND[2]]].forEach(([u0, y]) => {
      fbx(Mt, fr, u0, u1, y - 0.08, y, dp, 0);
      for (const yr of [y + 1.0, y + 0.5]) {
        fbx(Mt, fr, u0, u1, yr - 0.05, yr, dp, dp + 0.05);
        for (const ue of [u0, u1 - 0.05]) fbx(Mt, fr, ue, ue + 0.05, yr - 0.05, yr, dp + 0.05, 0);
      }
      const n = Math.round((u1 - u0) / 0.28);
      for (let i = 0; i <= n; i++) rodF(u0 + 0.025 + (u1 - u0 - 0.05) * i / n, dp + 0.025, y, y + 1.0, i % 5 ? 0.03 : 0.06);
      for (const ue of [u0 + 0.025, u1 - 0.025]) for (const d of [-0.9, -0.6, -0.3]) rodF(ue, d, y, y + 1.0, 0.03);
      for (const u of [u0 + 0.3, (u0 + u1) / 2, u1 - 0.3]) beam(Mt, fr.P(u, y - 1.05, 0), fr.P(u, y - 0.08, dp + 0.12), 0.06, 0.06);
    });
    const flight = (ua, ya, ub, yb) => {
      const dA = -0.5, dB = -1.12, n = Math.max(4, Math.round((ya - yb) / 0.3));
      for (const d of [dA, dB]) beam(Mt, fr.P(ua, ya, d), fr.P(ub, yb, d), 0.05, 0.22);
      for (let i = 1; i < n; i++) {
        const t = i / n, u = ua + (ub - ua) * t, y = ya + (yb - ya) * t;
        fbx(Mt, fr, u - 0.13, u + 0.13, y - 0.035, y, dB + 0.03, dA - 0.03);
      }
      for (const d of [dA, dB]) {
        beam(Mt, fr.P(ua, ya + 0.9, d), fr.P(ub, yb + 0.9, d), 0.04, 0.04);
        rodF(ub, d, yb, yb + 0.9, 0.04);
      }
    };
    flight(cols[2] - 0.45, LAND[2], cols[1] - 0.55, LAND[1]);
    flight(cols[1] - 0.25, LAND[1], cols[0] - 0.4, LAND[0]);
    flight(cols[2] + 0.3, LAND[0], cols[3] + 0.3, 2.9);
  }

  // ---------------------------------------------------------------- roof: radome penthouse, mechanical box in a lattice frame, mast
  {
    // brick penthouse near the east edge: a taller pier in front of the dish antenna, a lower mass north of it
    bx(Bk, 27.7, 30.3, DECK - 0.1, 21.4, -7.8, -5.3, C.brickD);
    bx(Bk, 26.6, 30.3, DECK - 0.1, 20.9, -11.4, -7.8, C.brickD);
    bx(St, 27.6, 30.4, 21.4, 21.52, -7.9, -5.2, C.cope);
    bx(St, 26.5, 30.4, 20.9, 21.02, -11.5, -7.9, C.cope);
    quad(Mt, [26.58, DECK, -10.4], [26.58, DECK, -9.4], [26.58, DECK + 2.1, -9.4], [26.58, DECK + 2.1, -10.4], [-1, 0, 0], K.door);
    // parabolic dish antenna behind the pier, facing south-west and tilted up; ribbed back, feed on three struts
    {
      const R = 1.8, DEP = 0.5, ctr = new V3(27.3, 22.2, -4.3), f = new V3(-0.61, 0.33, 0.79).normalize();
      const q = new THREE.Quaternion().setFromUnitVectors(new V3(0, 1, 0), f);
      const X = (r, a, off = 0) => new V3(r * Math.cos(a), DEP * (r / R) ** 2 - DEP + off, r * Math.sin(a)).applyQuaternion(q).add(ctr).toArray();
      const prof = []; for (let i = 0; i <= 6; i++) { const r = R * i / 6; prof.push(new V2(Math.max(0.01, r), DEP * (r / R) ** 2 - DEP)); }
      const place = (g) => { g.applyQuaternion(q); g.translate(ctr.x, ctr.y, ctr.z); return g; };
      add(St, place(new THREE.LatheGeometry(prof, 18)), C.dishB);                       // convex back
      add(St, place(new THREE.LatheGeometry(prof.slice().reverse(), 18)), C.dish);     // concave face
      for (let k = 0; k < 12; k++) {
        const a = k / 12 * Math.PI * 2;
        beam(Mt, X(0.2, a, -0.08), X(0.95, a, -0.08), 0.06, 0.06, K.rib, f.toArray());
        beam(Mt, X(0.95, a, -0.08), X(R - 0.02, a, -0.08), 0.06, 0.06, K.rib, f.toArray());
      }
      const hub = new V3(...X(0, 0, -0.25)), focus = new V3(...X(0, 0, R * R / (4 * DEP)));
      beam(Mt, X(0, 0, -0.02), hub.toArray(), 0.5, 0.5, K.mount, [0, 1, 0]);
      for (const a of [Math.PI / 2, Math.PI * 7 / 6, Math.PI * 11 / 6]) beam(Mt, X(R * 0.92, a, 0.05), focus.toArray(), 0.04, 0.04, K.mount);
      add(Mt, kit.box(0.28, 0.28, 0.28, focus.x, focus.y - 0.14, focus.z), K.mount);
      add(Mt, kit.cyl(0.14, 0.18, hub.y - 0.15 - DECK, hub.x, DECK, hub.z, 8), K.mount);
    }
    // grey mechanical box inside a light steel lattice frame
    bx(Mt, 19.8, 24.7, DECK - 0.1, 22.2, -18.5, -13.5, K.box);
    bx(Mt, 19.7, 24.8, 22.2, 22.35, -18.6, -13.4, K.boxD);
    for (const y of [19.3, 20.4, 21.5]) bx(Mt, 19.76, 24.74, y, y + 0.08, -18.54, -13.46, K.boxD);
    const fx0 = 19.2, fx1 = 25.2, fz0 = -19.0, fz1 = -12.4, ft = 22.75, nx = 7;
    for (let i = 0; i <= nx; i++) { const x = fx0 + (fx1 - fx0) * i / nx; for (const z of [fz0, fz1]) rod(Mt, x, z, DECK, ft, 0.08, K.galv); }
    for (const x of [fx0, fx1]) for (const t of [1 / 3, 2 / 3]) rod(Mt, x, fz0 + (fz1 - fz0) * t, DECK, ft, 0.08, K.galv);
    for (const y of [ft - 0.08, 22.0]) {
      for (const z of [fz0, fz1]) beam(Mt, [fx0, y, z], [fx1, y, z], 0.08, 0.08, K.galv);
      for (const x of [fx0, fx1]) beam(Mt, [x, y, fz0], [x, y, fz1], 0.08, 0.08, K.galv);
    }
    for (let i = 0; i < nx; i++) {
      const xa = fx0 + (fx1 - fx0) * i / nx, xb = fx0 + (fx1 - fx0) * (i + 1) / nx;
      for (const z of [fz0, fz1]) beam(Mt, [i % 2 ? xa : xb, 21.2, z], [i % 2 ? xb : xa, 22.0, z], 0.05, 0.05, K.galv, [0, 0, 1]);
    }
    // TV mast near the set-back's parapet
    rod(Mt, 3.0, -17.9, DECK, 23.5, 0.08, K.mast);
    beam(Mt, [1.8, 23.15, -17.9], [4.6, 23.15, -17.9], 0.05, 0.05, K.mast);
    for (let i = 0; i < 6; i++) { const x = 2.0 + i * 0.5, w = 1.3 - i * 0.12; beam(Mt, [x, 23.15, -17.9 - w / 2], [x, 23.15, -17.9 + w / 2], 0.03, 0.03, K.mast, [1, 0, 0]); }
    for (const s of [-1, 1]) beam(Mt, [3.0, 22.4, -17.9], [3.0 + s * 1.6, DECK + 0.05, -17.9 + 1.2], 0.025, 0.025, K.mast);
    // patched membrane, hatch and vents
    for (const [x, z, w, d, c] of [[-22, 8, 9, 6, '#666460'], [6, 10, 12, 5, '#585652'], [-4, -10, 7, 8, '#64625e'], [14, 2, 6, 9, '#5a5854'], [-27, -16, 5, 5, '#615f5b']])
      quad(St, [x - w / 2, DECK + 0.04, z - d / 2], [x + w / 2, DECK + 0.04, z - d / 2], [x + w / 2, DECK + 0.04, z + d / 2], [x - w / 2, DECK + 0.04, z + d / 2], [0, 1, 0], c);
    bx(Mt, -20.6, -19.4, DECK - 0.05, DECK + 0.6, -1.6, -0.4, K.boxD);
    for (const [x, z, w, h] of [[-6, 4, 1.2, 0.9], [8, -4, 0.9, 0.7], [-26, -12, 1.4, 1.0], [12, 12, 1.0, 0.8], [-12, 15, 0.8, 0.6]]) bx(Mt, x - w / 2, x + w / 2, DECK - 0.05, DECK + h, z - w / 2, z + w / 2, K.galv);
  }
  // two exhaust stacks up the set-back wall, on brackets, rising above the coping
  for (const u of [24.22, 29.7]) {
    const [x, , z] = FR.P(u, 0, -0.45);
    add(Mt, kit.cyl(0.17, 0.17, 20.4 - BAND[1], x, BAND[1], z, 8, true), K.pipe);
    add(Mt, kit.cyl(0.3, 0.3, 0.07, x, 20.75, z, 8), K.pipe);
    for (const y of [7.5, 11.5, 15.5, 18.2]) fbx(Mt, FR, u - 0.04, u + 0.04, y, y + 0.07, -0.3, 0, K.pipe);
    rod(Mt, x, z, 20.4, 20.75, 0.05, K.pipe);
  }

  // ---------------------------------------------------------------- collision, materials and meshes
  const fp = kit.footprint('w52158249');
  if (fp) kit.collidePoly(fp.outer, COP);
  const brick = kit.material({ color: '#ffffff', kind: 0, vertexColors: true });
  const stone = kit.material({ color: '#ffffff', kind: 2, vertexColors: true });
  const glass = kit.material({ color: '#1d262b', kind: 4 });
  const metal = kit.material({ color: '#ffffff', kind: 5, rough: 0.6, metal: 0.3, vertexColors: true });
  const fin = (M) => {
    for (const [col, T] of Object.entries(M.t)) {
      if (!T.length) continue;
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(T, 3)); g.computeVertexNormals();
      if (M.vc) kit.tint(g, col);
      M.g.push(g);
    }
    for (const g of M.g) if (!g.attributes.normal) g.computeVertexNormals();
    return M.g;
  };
  const group = new THREE.Group();
  group.add(kit.merge(fin(Bk), brick), kit.merge(fin(St), stone), kit.merge(fin(Gl), glass), kit.merge(fin(Mt), metal));
  group.rotation.y = PHI; group.position.set(OX, 0, OZ);
  return { object: group };
}
