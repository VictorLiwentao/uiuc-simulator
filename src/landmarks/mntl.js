// Nick Holonyak Jr. Micro and Nanotechnology Laboratory (HMNTL), 208 N Wright St, on the Engineering campus between
// Wright Street (west), ECEB (north), Newmark (east) and Kenney Gym (south). Modelled from photos of the entrance
// corner and the Upwells plaza, the glass entrance doors, and the service side:
//  - the long office/lab wing (east, south and west fronts): red-brick piers with tall recessed window strips (blue
//    glass, pale grey spandrels and transoms), the piers clad in blue-grey metal above the second floor, and a
//    screened top storey (grey fins under a beam, open to the sky between them);
//  - at the north-east entrance corner: a solid brick end tower, then a five-storey curtain-wall block of green-tinted
//    glass (pale spandrel rows over darker vision glass, dark mullions) above a glazed lobby, with a framed glass
//    vestibule lettered MICRO AND NANOTECHNOLOGY LABORATORY; beside it a lower limestone-clad slab on a brick ground
//    storey whose long face (a column of grey windows over a recessed brick panel) looks onto the plaza; then a tall
//    light-grey open portal frame (two legs and a deep top beam) round a glazed bay over a brick ground storey with a
//    recessed porch, and a plain brick mass with a glazed slot; a side door in the notch beside the cleanroom block;
//  - the cleanroom block (north and Wright Street fronts) in the same brick and grey with fewer strips, brick and
//    metal mechanical penthouses on its roof; on the south a lower service block with a roll-up door, a walled
//    service court with a sliding gate, and a cluster of stainless exhaust stacks in a white steel frame;
//  - the round brick-paved plaza north-east of the entrance with a low brick seat wall under limestone caps, three
//    openings flanked by ball-topped piers, and in the middle Stephen Luecking's Upwells fountain (1991): a dark
//    bronze column with an openwork knot ball in a round limestone-edged basin, half covered by a grate, with a
//    rill running north.
// The fountain's artist, date and position and the paths come from the map data; the south and west fronts of the
// wing and the cleanroom's north and Wright Street fronts were not photographed and continue the same language.
import { drawDoor } from './door-kit.js';
export const meta = { name: 'Holonyak Micro and Nanotechnology Laboratory', osm: ['r8840903'] };

export function build(kit) {
  const { THREE } = kit;
  const V3 = THREE.Vector3, V2 = THREE.Vector2;

  // ---------------------------------------------------------------- colours
  const R = { brick: '#8b4a39', dark: '#6f3a2d', pave: '#a3866f', seat: '#8a4a3a', groove: '#6b392c' };
  const C = { grey: '#7f898f', span: '#c4c9ca', beige: '#d3c9b4', joint: '#b8ad97', portal: '#b3b1a9', portalDk: '#a19f98',
    cope: '#bdbbb4', roof: '#77746e', white: '#e9e7e1', sill: '#c9c4b8', conc: '#a7a49c', lime: '#d8cfbb', roll: '#d5d6d2',
    pent: '#9ea3a5', letter: '#eeeeea', soffit: '#cfccc4' };
  const G = { vest: '#4b6779', vis: '#42606a', pale: '#9cc2b6', strip: '#31454d', lobby: '#22302f', water: '#2b3b41', slot: '#2c3a42' };
  const K = { silver: '#b9bec2', mull: '#3a3f43', dark: '#2a2d2f', steel: '#d3d6d7', stain: '#c6cbce', bronze: '#3e3127', grate: '#242424',
    gate: '#7b7f82', vent: '#aab0b3', unit: '#b9bdbd' };

  // ---------------------------------------------------------------- buckets and low-level helpers
  const mk = (col) => ({ g: [], t: {}, col });
  const Bk = mk(R.brick), Tr = mk(C.grey), Gl = mk(G.vis), Mt = mk(K.mull);   // brick, smooth (stone/paint/panels), glass, metal
  const add = (M, g, col) => { kit.tint(g, col || M.col); M.g.push(g); return g; };
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const crs = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  function tri(M, a, b, c, hint) {
    const T = M.t[M.col] || (M.t[M.col] = []);
    if (hint && dot(crs(sub(b, a), sub(c, a)), hint) < 0) T.push(...a, ...c, ...b); else T.push(...a, ...b, ...c);
  }
  function quad(M, a, b, c, d, hint) { tri(M, a, b, c, hint); tri(M, a, c, d, hint); }
  const bxw = (M, col, x0, x1, y0, y1, z0, z1) => add(M, kit.box(x1 - x0, y1 - y0, z1 - z0, (x0 + x1) / 2, y0, (z0 + z1) / 2), col);
  const cyl = (M, col, r0, r1, h, x, y, z, seg = 10, open = false) => add(M, kit.cyl(r0, r1, h, x, y, z, seg, open), col);
  // a box from p to q with cross-section a x b (b along 'up')
  function beam(M, col, p, q, a, b, up = [0, 1, 0]) {
    const P = new V3(...p), Q = new V3(...q), L = P.distanceTo(Q), g = new THREE.BoxGeometry(a, b, L);
    g.applyMatrix4(new THREE.Matrix4().lookAt(P, Q, new V3(...up)));
    g.translate((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2); return add(M, g, col);
  }
  const lathe = (M, col, pts, x, y, z, seg) => add(M, new THREE.LatheGeometry(pts.map(([r, h]) => new V2(r, h)), seg).translate(x, y, z), col);

  // A facade plane: origin (px,pz) is its left end seen from outside, (nx,nz) the outward normal, u runs along it.
  // Depth 'dep' is measured inward from the wall face; negative = in front of it.
  function frame(px, pz, nx, nz) {
    const dx = nz, dz = -nx;
    const m = new THREE.Matrix4().makeBasis(new V3(dx, 0, dz), new V3(0, 1, 0), new V3(nx, 0, nz)).setPosition(px, 0, pz);
    return { m, n: [nx, 0, nz], d: [dx, 0, dz], P: (u, y, dep = 0) => [px + dx * u - nx * dep, y, pz + dz * u - nz * dep] };
  }
  // box in facade space: u0..u1 along, y0..y1 up, depth d0..d1
  function fbx(M, col, fr, u0, u1, y0, y1, d0, d1) {
    const g = new THREE.BoxGeometry(u1 - u0, y1 - y0, d1 - d0);
    g.translate((u0 + u1) / 2, (y0 + y1) / 2, -(d0 + d1) / 2); g.applyMatrix4(fr.m); return add(M, g, col);
  }
  function fq(M, col, fr, u0, u1, y0, y1, dep) { M.col = col; quad(M, fr.P(u0, y0, dep), fr.P(u1, y0, dep), fr.P(u1, y1, dep), fr.P(u0, y1, dep), fr.n); }

  // A wall plane between heights ya..yb with rectangular openings. Openings that cross ya or yb become notches (so a
  // brick band and a cladding band can share one window strip without T-junctions); each gets reveals h.D deep.
  function band(M, col, fr, u0, u1, ya, yb, holes) {
    if (yb - ya < 1e-3) return;
    const ins = [], lo = [], hi = [], eps = 1e-4;
    for (const h of holes) {
      if (h.u1 <= u0 || h.u0 >= u1 || h.y1 <= ya + eps || h.y0 >= yb - eps) continue;
      const c = { ...h, y0: Math.max(h.y0, ya), y1: Math.min(h.y1, yb), b: h.y0 > ya + eps, t: h.y1 < yb - eps };
      if (!c.b) lo.push(c); else if (!c.t) hi.push(c); else ins.push(c);
    }
    lo.sort((a, b) => a.u0 - b.u0); hi.sort((a, b) => b.u0 - a.u0);
    const pts = [[u0, ya]];
    for (const h of lo) pts.push([h.u0, ya], [h.u0, h.y1], [h.u1, h.y1], [h.u1, ya]);
    pts.push([u1, ya], [u1, yb]);
    for (const h of hi) pts.push([h.u1, yb], [h.u1, h.y0], [h.u0, h.y0], [h.u0, yb]);
    pts.push([u0, yb]);
    const sh = new THREE.Shape(pts.map(([u, y]) => new V2(u, y)));
    for (const h of ins) sh.holes.push(new THREE.Path([new V2(h.u0, h.y0), new V2(h.u1, h.y0), new V2(h.u1, h.y1), new V2(h.u0, h.y1)]));
    const g = new THREE.ShapeGeometry(sh); g.applyMatrix4(fr.m); add(M, g, col);
    M.col = col;
    const P = fr.P, nd = [-fr.d[0], 0, -fr.d[2]];
    for (const h of [...lo, ...hi, ...ins]) {
      const D = h.D;
      quad(M, P(h.u0, h.y0), P(h.u0, h.y1), P(h.u0, h.y1, D), P(h.u0, h.y0, D), fr.d);
      quad(M, P(h.u1, h.y0), P(h.u1, h.y1), P(h.u1, h.y1, D), P(h.u1, h.y0, D), nd);
      if (h.b) quad(M, P(h.u0, h.y0), P(h.u1, h.y0), P(h.u1, h.y0, D), P(h.u0, h.y0, D), [0, 1, 0]);
      if (h.t) quad(M, P(h.u0, h.y1), P(h.u1, h.y1), P(h.u1, h.y1, D), P(h.u0, h.y1, D), [0, -1, 0]);
    }
  }
  // the inner face of a parapet (seen from the roof) and its coping
  function parapet(fr, L, slab, pt, e0, e1, M, col) {
    fbx(M, col, fr, -e0, L + e1, slab, pt, 0.02, 0.32);
    fbx(Tr, C.cope, fr, -0.04 - e0, L + 0.04 + e1, pt, pt + 0.08, -0.04, 0.36);
  }

  // ---------------------------------------------------------------- what goes inside an opening
  function content(fr, h, base) {
    const y0 = Math.max(h.y0, base), um = (h.u0 + h.u1) / 2, D = h.D;
    switch (h.kind) {
      case 'strip': {          // tall window strip: blue glass, pale spandrels at the floors, thin transoms, a mullion
        fq(Gl, G.strip, fr, h.u0, h.u1, y0, h.y1, D);
        for (const y of [8.9, 12.7]) if (y - 0.4 > y0 && y + 0.4 < h.y1) fq(Tr, C.span, fr, h.u0, h.u1, y - 0.4, y + 0.4, D - 0.03);
        for (const y of [6.95, 10.8, 14.55]) if (y > y0 + 0.1 && y < h.y1 - 0.1) fq(Tr, C.span, fr, h.u0, h.u1, y - 0.06, y + 0.06, D - 0.03);
        if (h.u1 - h.u0 > 1.6) fq(Mt, K.mull, fr, um - 0.04, um + 0.04, y0, h.y1, D - 0.07);
        break;
      }
      case 'gwin': case 'win': {   // a window: glass, dark mullion and transom, precast sill
        fq(Gl, G.vis, fr, h.u0, h.u1, y0, h.y1, D);
        if (h.u1 - h.u0 > 1.4) fq(Mt, K.mull, fr, um - 0.045, um + 0.045, y0, h.y1, D - 0.04);
        if (h.y1 - y0 > 2.2) fq(Mt, K.mull, fr, h.u0, h.u1, h.y1 - 0.95, h.y1 - 0.86, D - 0.04);
        fbx(Tr, C.sill, fr, h.u0 - 0.08, h.u1 + 0.08, h.y0 - 0.1, h.y0 + 0.03, -0.07, D - 0.02);
        break;
      }
      case 'slot': {           // stair-tower glass slot with a spandrel at each landing
        fq(Gl, G.slot, fr, h.u0, h.u1, y0, h.y1, D);
        for (let y = 4.6; y < h.y1 - 0.5; y += 3.7) if (y - 0.35 > y0) fq(Tr, C.span, fr, h.u0, h.u1, y - 0.35, y + 0.35, D - 0.03);
        break;
      }
      case 'band': {           // horizontal glazed band (penthouse level of the cleanroom block)
        fq(Gl, G.vis, fr, h.u0, h.u1, y0, h.y1, D);
        for (let u = h.u0 + 1.5; u < h.u1 - 0.3; u += 1.5) fq(Mt, K.mull, fr, u - 0.04, u + 0.04, y0, h.y1, D - 0.04);
        fq(Mt, K.mull, fr, h.u0, h.u1, (y0 + h.y1) / 2 - 0.04, (y0 + h.y1) / 2 + 0.04, D - 0.04);
        break;
      }
      case 'roll': {           // roll-up door: pale ribbed panel and a dark hood
        fq(Tr, C.roll, fr, h.u0, h.u1, y0, h.y1, D);
        for (let y = y0 + 0.45; y < h.y1 - 0.2; y += 0.45) fbx(Tr, C.cope, fr, h.u0, h.u1, y - 0.025, y + 0.025, D - 0.04, D);
        fbx(Mt, K.dark, fr, h.u0 - 0.15, h.u1 + 0.15, h.y1, h.y1 + 0.35, -0.25, 0);
        break;
      }
      case 'door': {           // steel service door
        fq(Mt, K.gate, fr, h.u0, h.u1, y0, h.y1, D);
        break;
      }
      case 'panel': {          // recessed brick panel with soldier-course bands
        fq(Bk, R.dark, fr, h.u0, h.u1, y0, h.y1, D);
        for (let y = y0 + 0.5; y < h.y1 - 0.2; y += 0.62) fbx(Bk, R.brick, fr, h.u0, h.u1, y, y + 0.2, D - 0.1, D);
        break;
      }
      case 'beigewin': {       // grey windows in the limestone block
        fq(Gl, G.slot, fr, h.u0, h.u1, y0, h.y1, D);
        const n = Math.max(1, Math.round((h.y1 - y0) / 1.45));
        for (let i = 1; i < n; i++) { const y = y0 + i * (h.y1 - y0) / n; fq(Tr, C.span, fr, h.u0, h.u1, y - 0.11, y + 0.11, D - 0.03); }
        if (h.u1 - h.u0 > 1.6) fq(Tr, C.span, fr, um - 0.05, um + 0.05, y0, h.y1, D - 0.05);
        break;
      }
      case 'lobby': {          // glazed doors of a side entrance
        doorSet(fr, um, D, { w: h.u1 - h.u0, h: h.y1 - Math.max(0, y0), y0: Math.max(0, y0) });
        break;
      }
    }
  }
  // glass doors (door-kit.js) with their pane at depth dep
  function doorSet(fr, u, dep, o) {
    drawDoor({ pull: 'bar', ...o }, u, dep, (role, u0, u1, y0, y1, d0, d1) => {
      if (role === 'glass') fq(Gl, G.lobby, fr, u0, u1, y0, y1, d0); else fbx(Mt, role === 'pull' ? '#c6cacc' : K.mull, fr, u0, u1, y0, y1, d0, d1);
    });
  }

  // ---------------------------------------------------------------- the wing: brick piers, window strips, screened top
  const BAY = 4.4, SWID = 2.3, S0 = 5.0, S1 = 16.4, GREY = 11.2, TOP0 = 17.0, BEAM = 18.75, PTW = 19.4, TW = 3.0;
  function wingFace(fr, L, o = {}) {
    const base = o.base ?? -0.3, e0 = o.e0 || 0, e1 = o.e1 || 0;
    const n = o.n ?? Math.max(0, Math.floor((L - 1.2) / BAY));
    const m = (L - n * BAY) / 2, cs = [], holes = [];
    for (let k = 0; k < n; k++) {
      const uc = m + BAY * (k + 0.5); cs.push(uc);
      holes.push({ u0: uc - SWID / 2, u1: uc + SWID / 2, y0: S0, y1: S1, D: 0.38, kind: 'strip' });
      if (base < 0.5) holes.push({ u0: uc - SWID / 2, u1: uc + SWID / 2, y0: 0.85, y1: 4.1, D: 0.3, kind: 'gwin' });
    }
    band(Bk, R.brick, fr, 0, L, base, GREY, holes);
    band(Tr, C.grey, fr, 0, L, Math.max(base, GREY), TOP0, holes);
    for (const h of holes) content(fr, h, base);
    // screened top storey: grey fins between the open bays, a beam and a coping
    let u = -e0;
    for (const uc of cs) { fbx(Tr, C.grey, fr, u, uc - TW / 2, TOP0, BEAM, 0, 0.35); u = uc + TW / 2; }
    fbx(Tr, C.grey, fr, u, L + e1, TOP0, BEAM, 0, 0.35);
    fbx(Tr, C.grey, fr, -e0, L + e1, BEAM, PTW, 0, 0.35);
    fbx(Tr, C.cope, fr, -0.04 - e0, L + 0.04 + e1, PTW, PTW + 0.08, -0.04, 0.39);
  }
  // brick (and optional grey cladding above 'grey') with openings, and a parapet behind
  function plainFace(fr, L, o) {
    const base = o.base ?? -0.3, holes = o.holes || [], gy = o.grey ?? o.pt;
    band(Bk, o.bc || R.brick, fr, 0, L, base, Math.min(gy, o.pt), holes);
    if (gy < o.pt) band(Tr, C.grey, fr, 0, L, Math.max(base, gy), o.pt, holes);
    for (const h of holes) content(fr, h, base);
    if (o.slab != null) parapet(fr, L, o.slab, o.pt, o.e0 || 0, o.e1 || 0, gy < o.pt ? Tr : Bk, gy < o.pt ? C.grey : (o.bc || R.brick));
    else fbx(Tr, C.cope, fr, -0.04 - (o.e0 || 0), L + 0.04 + (o.e1 || 0), o.pt, o.pt + 0.08, -0.04, 0.36);
  }
  const strip = (u, w = 1.6, y0 = S0, y1 = S1) => ({ u0: u - w / 2, u1: u + w / 2, y0, y1, D: 0.34, kind: 'strip' });
  const gwin = (u, w = 1.6, y0 = 0.85, y1 = 3.7) => ({ u0: u - w / 2, u1: u + w / 2, y0, y1, D: 0.3, kind: 'gwin' });

  // ---------------------------------------------------------------- curtain wall of the glass block
  const GF = [4.6, 8.3, 12.0, 15.7, 19.4], GTOP = 20.5, GPT = 20.6, GSLAB = 19.9;
  function curtain(fr, L, y0, y1, o = {}) {
    const dep = 0.06, rows = [], lines = new Set();
    for (const f of GF) {
      const nx = f === 19.4 ? GTOP : f + 3.7;
      const parts = f === 19.4 ? [[f, nx, G.pale]] : [[f, f + 1.1, G.pale], [f + 1.1, nx, G.vis]];
      for (const [a, b, col] of parts) { const A = Math.max(a, y0), B = Math.min(b, y1); if (B - A > 0.02) rows.push([A, B, col]); }
      for (const y of [f, f + 1.1, f + 2.4]) if (y > y0 + 0.05 && y < y1 - 0.05) lines.add(y);
    }
    for (const [a, b, col] of rows) fq(Gl, col, fr, 0, L, a, b, dep);
    const nc = Math.max(1, Math.round(L / (o.mw || 1.5))), cw = L / nc;
    for (let i = 0; i <= nc; i++) { if ((i === 0 && o.skip0) || (i === nc && o.skip1)) continue; const u = i * cw; fbx(Mt, K.mull, fr, u - 0.045, u + 0.045, y0, y1, -0.1, dep); }
    for (const y of lines) fbx(Mt, K.mull, fr, 0, L, y - 0.04, y + 0.04, -0.08, dep);
    if (y1 >= GTOP - 0.01) fbx(Mt, K.mull, fr, -0.05, L + 0.05, GTOP, GPT, -0.12, 0.3);
  }
  // the glazed ground storey of the glass block (lobby), heavy frames
  function lobby(fr, L, o = {}) {
    const dep = 0.1, n = o.n ?? Math.max(1, Math.round(L / 2.2)), fc = o.frame || K.mull, hw = o.frame ? 0.05 : 0.07;
    fq(Gl, o.glass || G.lobby, fr, 0, L, 0, 4.35, dep);
    for (let i = 0; i <= n; i++) { const u = i * L / n; fbx(Mt, fc, fr, u - hw, u + hw, 0, 4.35, -0.12, dep); }
    if (!o.noTransom) fbx(Mt, fc, fr, 0, L, 3.25, 3.37, -0.1, dep);
    if (o.lowRail) fbx(Mt, fc, fr, 0, L, 1.05, 1.13, -0.1, dep);
    if (o.frame) fbx(Mt, fc, fr, 0, L, 0, 0.12, -0.1, dep);                // sill rail of a framed vestibule
    fbx(Mt, o.frame ? fc : K.dark, fr, -0.05, L + 0.05, 4.35, 4.6, -0.14, 0.3);   // floor-edge fascia
  }

  // ---------------------------------------------------------------- lettering (a small stroke font)
  const FONT = {
    A: [[0, 0, 0.5, 1], [0.5, 1, 1, 0], [0.22, 0.38, 0.78, 0.38]],
    B: [[0, 0, 0, 1], [0, 1, 0.78, 1], [0, 0.5, 0.78, 0.5], [0, 0, 0.85, 0], [0.85, 0.56, 0.85, 0.94], [0.92, 0.06, 0.92, 0.44]],
    C: [[0, 0, 0, 1], [0, 1, 1, 1], [0, 0, 1, 0]],
    D: [[0, 0, 0, 1], [0, 1, 0.72, 1], [0, 0, 0.72, 0], [0.96, 0.16, 0.96, 0.84]],
    E: [[0, 0, 0, 1], [0, 1, 1, 1], [0, 0.5, 0.75, 0.5], [0, 0, 1, 0]],
    G: [[0, 0, 0, 1], [0, 1, 1, 1], [0, 0, 1, 0], [1, 0, 1, 0.45], [0.55, 0.45, 1, 0.45]],
    H: [[0, 0, 0, 1], [1, 0, 1, 1], [0, 0.5, 1, 0.5]],
    I: [[0.5, 0, 0.5, 1]],
    L: [[0, 0, 0, 1], [0, 0, 1, 0]],
    M: [[0, 0, 0, 1], [1, 0, 1, 1], [0, 1, 0.5, 0.35], [0.5, 0.35, 1, 1]],
    N: [[0, 0, 0, 1], [1, 0, 1, 1], [0, 1, 1, 0]],
    O: [[0, 0, 0, 1], [1, 0, 1, 1], [0, 1, 1, 1], [0, 0, 1, 0]],
    R: [[0, 0, 0, 1], [0, 1, 1, 1], [1, 1, 1, 0.5], [0, 0.5, 1, 0.5], [0.35, 0.5, 1, 0]],
    T: [[0, 1, 1, 1], [0.5, 0, 0.5, 1]],
    Y: [[0, 1, 0.5, 0.5], [1, 1, 0.5, 0.5], [0.5, 0.5, 0.5, 0]],
  };
  function stroke(M, fr, ua, ya, ub, yb, t, dep) {
    let du = ub - ua, dy = yb - ya; const L = Math.hypot(du, dy) || 1; du /= L; dy /= L;
    ua -= du * t / 2; ya -= dy * t / 2; ub += du * t / 2; yb += dy * t / 2;
    const pu = -dy * t / 2, py = du * t / 2;
    quad(M, fr.P(ua + pu, ya + py, dep), fr.P(ua - pu, ya - py, dep), fr.P(ub - pu, yb - py, dep), fr.P(ub + pu, yb + py, dep), fr.n);
  }
  function letters(fr, text, uc, yb, hgt, pitch, dep) {
    const lw = hgt * 0.62, t = hgt * 0.13;
    let u = uc - pitch * text.length / 2;
    Tr.col = C.letter;
    for (const ch of text) {
      const s = FONT[ch], o = u + (pitch - lw) / 2;
      if (s) for (const [x0, y0, x1, y1] of s) stroke(Tr, fr, o + x0 * lw, yb + y0 * hgt, o + x1 * lw, yb + y1 * hgt, t, dep);
      u += pitch;
    }
  }

  const APT0 = 19.4, ASLAB0 = 18.5, AGREY0 = 16.8;          // cleanroom block: parapet top, roof, grey band

  // ================================================================ the wing (office and lab block)
  // east front, the long one seen from the plaza (Quintessential Engineer stands in front of it, by the walk)
  wingFace(frame(-27.0, -694.2, 1, 0), 52.8, { n: 12 });
  // south front
  wingFace(frame(-68.0, -688.0, 0, 1), 37.6, { n: 8 });
  // south-east notch
  wingFace(frame(-30.4, -688.0, 1, 0), 6.2, { n: 1, e1: 0.35 });
  wingFace(frame(-30.4, -694.2, 0, 1), 3.4, { n: 0, e0: 0.35 });
  // south-west stub and the west front over the lawn
  wingFace(frame(-68.0, -691.4, -1, 0), 3.4, { n: 0 });
  wingFace(frame(-65.3, -691.4, 0, -1), 2.7, { n: 0, e0: 0.35 });
  wingFace(frame(-65.3, -719.5, -1, 0), 28.1, { n: 6, e1: 0.35 });
  // the wing's west wall above the service block
  wingFace(frame(-65.3, -733.8, -1, 0), 10.8, { n: 2, base: 12.8 });
  // corner stair pier between the wing and the service block
  bxw(Bk, R.brick, -68.6, -65.3, -0.3, 19.9, -723.0, -719.5);
  { const fr = frame(-68.6, -719.5, 0, 1);                       // a glazed slot up the stair, set on the face
    fq(Gl, G.slot, fr, 1.15, 2.15, 1.0, 18.0, -0.03);
    for (let y = 4.6; y < 17.6; y += 3.7) fq(Tr, C.span, fr, 1.15, 2.15, y - 0.35, y + 0.35, -0.06);
    for (const u of [1.15, 2.15]) fbx(Mt, K.mull, fr, u - 0.06, u + 0.06, 1.0, 18.0, -0.12, 0);
    fbx(Mt, K.mull, fr, 1.09, 2.21, 18.0, 18.12, -0.12, 0); fbx(Tr, C.sill, fr, 1.05, 2.25, 0.9, 1.0, -0.12, 0); }
  bxw(Tr, C.cope, -68.65, -65.25, 19.9, 19.98, -723.05, -719.45);
  // the brick end tower at the north-east corner (solid; it reads dark against the glass beside it)
  bxw(Bk, R.brick, -31.4, -27.0, -0.3, 20.0, -750.9, -747.0);
  bxw(Tr, C.cope, -31.45, -26.95, 20.0, 20.08, -750.95, -746.95);
  // wing roof (inside the screened top storey) and a metal-clad penthouse kept well back from the fronts
  Tr.col = C.roof;
  for (const [x0, x1, z0, z1] of [[-65.3, -27.0, -747.0, -694.2], [-65.3, -30.4, -694.2, -688.0], [-68.0, -65.3, -691.4, -688.0], [-65.3, -31.4, -750.9, -747.0]])
    quad(Tr, [x0, TOP0, z0], [x1, TOP0, z0], [x1, TOP0, z1], [x0, TOP0, z1], [0, 1, 0]);
  bxw(Tr, C.pent, -55.0, -39.0, TOP0, 20.4, -738.0, -706.0);
  bxw(Tr, C.cope, -55.1, -38.9, 20.4, 20.5, -738.1, -705.9);
  for (const [x, z] of [[-35.5, -730], [-35.5, -712], [-60, -700], [-48, -697.5]]) { bxw(Mt, K.unit, x - 1.4, x + 1.4, TOP0, TOP0 + 1.6, z - 1.0, z + 1.0); cyl(Mt, K.vent, 0.55, 0.55, 0.35, x, TOP0 + 1.6, z, 10); }

  // ================================================================ the glass block at the entrance corner
  // east face (over the lobby), north face beside the limestone block (the lettered entrance), and the faces that
  // show above the limestone block, the cleanroom roof and the wing roof
  { const fr = frame(-31.4, -750.9, 1, 0); curtain(fr, 10.6, 4.6, GTOP); lobby(fr, 10.6); }
  { const fr = frame(-31.4, -761.5, 0, -1); curtain(fr, 4.4, 4.6, GTOP, { mw: 1.47 }); lobby(fr, 4.4, { n: 1 }); }
  // the entrance vestibule: a box of clear, sky-reflecting glass in slim silver frames standing out from the lobby,
  // lettered in white on its front (left of the middle: the limestone pier stands before the right end)
  { const VZ = -763.0, VX0 = -35.8, VX1 = -31.9;
    const fr = frame(VX1, VZ, 0, -1); lobby(fr, VX1 - VX0, { lowRail: true, n: 1, noTransom: true, glass: G.vest, frame: K.silver });
    lobby(frame(VX1, -761.5, 1, 0), 1.5, { lowRail: true, n: 1, noTransom: true, glass: G.vest, frame: K.silver });
    Tr.col = C.roof; quad(Tr, [VX0, 4.58, VZ], [VX1, 4.58, VZ], [VX1, 4.58, -761.5], [VX0, 4.58, -761.5], [0, 1, 0]);
    letters(fr, 'MICRO AND', 1.6, 2.98, 0.26, 0.2, 0.05);
    letters(fr, 'NANOTECHNOLOGY', 1.6, 2.62, 0.26, 0.2, 0.05);
    letters(fr, 'LABORATORY', 1.6, 2.26, 0.26, 0.2, 0.05);
    kit.collideBox((VX0 + VX1) / 2, (VZ - 761.5) / 2, VX1 - VX0, 1.5, 0, 4.6); }
  // the rest of the glass block's north face: above the limestone slab and the brick mass, and full height in the notch
  // by the cleanroom block, where a side door meets the walk from the north
  const SPT = 15.5, SSLAB = 14.9, MPT = 17.0, MSLAB = 16.3, BX0 = -44.0, BX1 = -37.4, BZ = -770.5, BW = BX1 - BX0;
  curtain(frame(-35.8, -761.5, 0, -1), 1.6, SPT, GTOP, { mw: 1.6 });
  curtain(frame(BX0, -761.5, 0, -1), BX0 + 50.0, MPT, GTOP, { mw: 1.5 });
  { const fr = frame(-50.0, -761.5, 0, -1); curtain(fr, 7.7, 4.6, GTOP, { mw: 1.54 }); lobby(fr, 7.7, { n: 4 });
    doorSet(fr, 7.7 / 8, 0.09, { w: 7.7 / 4 - 0.14, h: 3.25 }); fbx(Mt, K.dark, fr, 0.05, 1.88, 3.05, 3.2, -1.3, 0); }
  curtain(frame(-57.7, -761.5, -1, 0), 10.6, 18.5, GTOP, { mw: 3.0 });
  curtain(frame(-57.7, -750.9, 0, 1), 26.3, TOP0, GTOP, { mw: 2.6 });
  // the glazed bay inside the portal: green glass from the first floor up to the portal beam, over a brick ground
  // storey with a deep recessed porch (the main entrance, where the walk from the north arrives); the bay's sides
  // show above the limestone slab and the brick mass
  const BF = -771.7;
  { const fr = frame(BX1, BF, 0, -1); curtain(fr, BW, 4.6, 19.7, { mw: 1.65 });
    const porch = { u0: 0.8, u1: BW - 0.8, y0: -0.3, y1: 3.9, D: 3.0, kind: 'lobby' };
    band(Bk, R.brick, fr, 0, BW, -0.3, 4.45, [porch]); content(fr, porch, 0);
    fbx(Tr, C.lime, fr, 0.8, BW - 0.8, -0.3, 0.06, -0.02, 2.98);   // the porch's floor
    fbx(Tr, C.lime, fr, -0.06, BW + 0.06, 4.45, 4.75, -0.07, 0.1); }
  curtain(frame(BX1, -761.5, 1, 0), 9.0, SPT, GTOP, { mw: 1.8 });
  curtain(frame(BX0, BZ, -1, 0), 9.0, MPT, GTOP, { mw: 1.8 });
  // roof and the inner face of its parapet
  Tr.col = C.roof;
  quad(Tr, [-57.7, GSLAB, -761.5], [-31.4, GSLAB, -761.5], [-31.4, GSLAB, -750.9], [-57.7, GSLAB, -750.9], [0, 1, 0]);
  quad(Tr, [BX0, GSLAB, BF], [BX1, GSLAB, BF], [BX1, GSLAB, -761.5], [BX0, GSLAB, -761.5], [0, 1, 0]);
  for (const [fr, L] of [[frame(-31.4, -750.9, 1, 0), 10.6], [frame(-31.4, -761.5, 0, -1), 6.0], [frame(BX0, -761.5, 0, -1), BX0 + 57.7],
    [frame(BX1, -761.5, 1, 0), 9.0], [frame(BX0, BZ, -1, 0), 9.0],
    [frame(-57.7, -761.5, -1, 0), 10.6], [frame(-57.7, -750.9, 0, 1), 26.3]])
    fbx(Tr, C.grey, fr, 0, L, GSLAB, GTOP, 0.14, 0.4);
  bxw(Mt, K.unit, -52, -45, GSLAB, GSLAB + 1.8, -758, -754);

  // ================================================================ the limestone slab in front of the glass block
  function beige(fr, L, holes, e0, e1) {
    band(Bk, R.brick, fr, 0, L, -0.3, 4.6, holes);
    band(Tr, C.beige, fr, 0, L, 4.6, SPT, holes);
    for (const h of holes) content(fr, h, -0.3);
    fbx(Tr, C.lime, fr, -0.06 - e0, L + 0.06 + e1, 4.45, 4.75, -0.07, 0.1);        // limestone string course
    // panel joints, broken round the openings
    for (let y = 5.95; y < SPT - 0.6; y += 1.2) {
      let a = 0;
      const cuts = holes.filter(h => y > h.y0 - 0.02 && y < h.y1 + 0.02).sort((p, q) => p.u0 - q.u0);
      for (const h of cuts) { if (h.u0 - a > 0.1) fq(Tr, C.joint, fr, a, h.u0, y - 0.018, y + 0.018, -0.025); a = h.u1; }
      if (L - a > 0.1) fq(Tr, C.joint, fr, a, L, y - 0.018, y + 0.018, -0.025);
    }
    parapet(fr, L, SSLAB, SPT, e0, e1, Tr, C.beige);
  }
  // its long east face looks onto the plaza: a column of grey windows and a recessed brick panel at the south end
  beige(frame(-35.8, -761.5, 1, 0), 9.0, [
    { u0: 1.85, u1: 4.45, y0: 0.6, y1: 3.9, D: 0.16, kind: 'panel' },
    { u0: 2.1, u1: 4.2, y0: 5.0, y1: 10.9, D: 0.25, kind: 'beigewin' },
  ], 0.32, 0);
  Tr.col = C.roof; quad(Tr, [BX1, SSLAB, BZ], [-35.8, SSLAB, BZ], [-35.8, SSLAB, -761.5], [BX1, SSLAB, -761.5], [0, 1, 0]);
  // the plain brick mass west of the bay (a slot window), facing north and into the notch
  plainFace(frame(BX0, BZ, 0, -1), BX0 + 50.0, { pt: MPT, slab: MSLAB, holes: [{ u0: 3.4, u1: 4.5, y0: 1.0, y1: 15.2, D: 0.3, kind: 'slot' }] });
  plainFace(frame(-50.0, BZ, -1, 0), 9.0, { pt: MPT, slab: MSLAB, e1: 0.32 });
  Tr.col = C.roof; quad(Tr, [-50.0, MSLAB, BZ], [BX0, MSLAB, BZ], [BX0, MSLAB, -761.5], [-50.0, MSLAB, -761.5], [0, 1, 0]);
  // the cleanroom block's face across the notch
  plainFace(frame(-57.7, -761.5, 1, 0), 11.2, { pt: APT0, slab: ASLAB0, grey: AGREY0, holes: [strip(6.0), gwin(6.0)] });

  // ================================================================ the portal: an open frame standing in front of the bay
  {
    const z0 = -772.7, z1 = BZ, top = 21.6, bb = 19.7;
    bxw(Tr, C.portal, BX1, -35.8, -0.3, top, z0, z1);              // east leg, in line with the limestone face
    bxw(Tr, C.portal, BX0 - 1.0, BX0, -0.3, top, z0, z1);          // west leg (slimmer), in front of the brick mass
    bxw(Tr, C.portal, BX0, BX1, bb, top, z0, z1 - 0.1);            // deep top beam
    bxw(Tr, C.cope, BX0 - 1.05, -35.75, top, top + 0.07, z0 - 0.05, z1);
    // shadow-gap joints between the cladding panels
    Tr.col = C.portalDk;
    for (let y = 3.6; y < bb; y += 3.6) for (const [xa, xb] of [[BX1, -35.8], [BX0 - 1.0, BX0]]) {
      quad(Tr, [xa, y - 0.03, z0 - 0.02], [xb, y - 0.03, z0 - 0.02], [xb, y + 0.03, z0 - 0.02], [xa, y + 0.03, z0 - 0.02], [0, 0, -1]);
      for (const [x, s] of [[xa - 0.02, -1], [xb + 0.02, 1]]) quad(Tr, [x, y - 0.03, z0], [x, y - 0.03, z1], [x, y + 0.03, z1], [x, y + 0.03, z0], [s, 0, 0]);
    }
    kit.collideBox((BX1 - 35.8) / 2, (z0 + z1) / 2, 1.6, z1 - z0, 0, top); kit.collideBox(BX0 - 0.5, (z0 + z1) / 2, 1.0, z1 - z0, 0, top);
  }

  // ================================================================ the cleanroom block (north and Wright Street fronts)
  const APT = APT0, ASLAB = ASLAB0, AGREY = AGREY0;
  { // north front, facing ECEB: narrow strips at a wider spacing, ground windows under them, grey band at the top
    const L = 56.9, holes = [];
    for (let k = 0; k < 7; k++) { const u = 4.6 + k * 7.95; holes.push(strip(u), gwin(u)); }
    plainFace(frame(-57.7, -772.7, 0, -1), L, { pt: APT, slab: ASLAB, grey: AGREY, holes });
  }
  plainFace(frame(-114.6, -772.7, -1, 0), 3.4, { pt: APT, slab: ASLAB, grey: AGREY, e1: 0.32 });
  plainFace(frame(-114.6, -769.3, 0, -1), 2.9, { pt: APT, slab: ASLAB, grey: AGREY, e0: 0.32 });
  plainFace(frame(-117.5, -769.3, -1, 0), 8.0, { pt: APT, slab: ASLAB, grey: AGREY, holes: [{ u0: 3.4, u1: 4.6, y0: 0.9, y1: 16.2, D: 0.3, kind: 'slot' }] });
  plainFace(frame(-117.5, -761.3, 0, 1), 2.3, { pt: APT, slab: ASLAB, grey: AGREY, e1: 0.32 });
  plainFace(frame(-115.2, -761.3, -1, 0), 17.6, { pt: APT, slab: ASLAB, grey: AGREY, e0: 0.32, holes: [strip(5.2), gwin(5.2), strip(12.4), gwin(12.4)] });
  // the lower service block (L) on the court
  const LPT = 11.5, LSLAB = 10.8;
  plainFace(frame(-115.2, -743.7, 0, -1), 2.9, { pt: LPT, slab: LSLAB });
  plainFace(frame(-118.1, -743.7, -1, 0), 7.3, { pt: LPT, slab: LSLAB, holes: [strip(3.65, 1.6, S0, 9.6), gwin(3.65)] });
  plainFace(frame(-118.1, -736.4, 0, 1), 4.1, { pt: LPT, slab: LSLAB, e1: 0.32 });
  plainFace(frame(-114.0, -736.4, -1, 0), 2.6, { pt: LPT, slab: LSLAB, e0: 0.32 });
  { const fr = frame(-114.0, -733.8, 0, 1);
    plainFace(fr, 19.7, { pt: LPT, slab: LSLAB, holes: [
      { u0: 5.8, u1: 10.0, y0: 0, y1: 4.6, D: 0.3, kind: 'roll' },
      { u0: 12.4, u1: 13.4, y0: 0, y1: 2.3, D: 0.15, kind: 'door' },
    ] });
    for (const y of [6.3, 7.1]) fq(Bk, R.groove, fr, 0.1, 19.6, y - 0.04, y + 0.04, -0.025);
    // wall lamp over the doors
    fbx(Mt, K.dark, fr, 12.7, 13.1, 2.7, 2.95, -0.25, 0); kit.lamp(...fr.P(12.9, 2.74, -0.2), 0.26, 16); }
  // walls of the taller blocks where they rise above the lower roofs
  plainFace(frame(-115.2, -743.7, 0, 1), 20.9, { base: LSLAB, pt: APT, slab: ASLAB, grey: AGREY, e1: 0.32,
    holes: [{ u0: 6.0, u1: 15.0, y0: 12.6, y1: 15.2, D: 0.3, kind: 'band' }] });
  plainFace(frame(-94.3, -743.7, -1, 0), 9.9, { base: LSLAB, pt: APT, slab: ASLAB, grey: AGREY });
  plainFace(frame(-94.3, -733.8, 0, 1), 29.0, { base: 12.8, pt: APT, slab: ASLAB, grey: AGREY,
    holes: [{ u0: 9.0, u1: 10.4, y0: 14.0, y1: 15.8, D: 0.25, kind: 'win' }, { u0: 18.0, u1: 19.4, y0: 14.0, y1: 15.8, D: 0.25, kind: 'win' }] });
  plainFace(frame(-65.3, -733.8, 1, 0), 17.1, { base: TOP0, pt: APT, slab: ASLAB, grey: AGREY, e1: 0.32 });
  plainFace(frame(-65.3, -750.9, 0, 1), 7.6, { base: TOP0, pt: APT, slab: ASLAB, grey: AGREY });
  // the service block with the loading dock (B)
  const BPT = 13.5, BSLAB = 12.8;
  plainFace(frame(-94.3, -733.8, -1, 0), 10.8, { pt: BPT, slab: BSLAB, holes: [{ u0: 6.6, u1: 7.6, y0: 0, y1: 2.3, D: 0.15, kind: 'door' }] });
  plainFace(frame(-94.3, -723.0, 0, 1), 11.6, { pt: BPT, slab: BSLAB, e1: 0.32, holes: [gwin(3.5, 1.4, 1.0, 3.4), gwin(8.0, 1.4, 1.0, 3.4), { u0: 2.8, u1: 4.2, y0: 6.0, y1: 8.0, D: 0.25, kind: 'win' }, { u0: 7.3, u1: 8.7, y0: 6.0, y1: 8.0, D: 0.25, kind: 'win' }] });
  plainFace(frame(-82.7, -723.0, -1, 0), 2.8, { pt: BPT, slab: BSLAB, e0: 0.32 });
  plainFace(frame(-82.7, -720.2, 0, 1), 4.6, { pt: BPT, slab: BSLAB, holes: [{ u0: 1.8, u1: 2.8, y0: 1.0, y1: 12.2, D: 0.25, kind: 'slot' }] });
  plainFace(frame(-78.1, -720.2, 1, 0), 2.8, { pt: BPT, slab: BSLAB, e1: 0.32 });
  { const fr = frame(-78.1, -723.0, 0, 1);
    plainFace(fr, 9.5, { pt: BPT, slab: BSLAB, e0: 0.32, holes: [{ u0: 0.9, u1: 4.3, y0: 0, y1: 4.2, D: 0.3, kind: 'roll' }, { u0: 5.2, u1: 8.6, y0: 0, y1: 4.2, D: 0.3, kind: 'roll' }] });
    fbx(Mt, K.dark, fr, 0.5, 9.0, 4.7, 4.9, -1.6, 0); }                       // dock canopy
  // roofs
  Tr.col = C.roof;
  for (const [x0, x1, z0, z1, y] of [
    [-114.6, -57.7, -772.7, -769.3, ASLAB], [-117.5, -57.7, -769.3, -761.3, ASLAB], [-115.2, -57.7, -761.3, -750.9, ASLAB],
    [-115.2, -65.3, -750.9, -743.7, ASLAB], [-94.3, -65.3, -743.7, -733.8, ASLAB],
    [-118.1, -94.3, -743.7, -736.4, LSLAB], [-114.0, -94.3, -736.4, -733.8, LSLAB],
    [-94.3, -65.3, -733.8, -723.0, BSLAB], [-82.7, -78.1, -723.0, -720.2, BSLAB]])
    quad(Tr, [x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1], [0, 1, 0]);
  // mechanical penthouses: a big brick one with a louvre band, a metal-clad one, units and fans
  {
    const yb = ASLAB, x0 = -106, x1 = -82, z0 = -767, z1 = -752, h = 23.2;
    bxw(Bk, R.brick, x0, x1, yb, h, z0, z1);
    bxw(Tr, C.cope, x0 - 0.05, x1 + 0.05, h, h + 0.08, z0 - 0.05, z1 + 0.05);
    for (const [fr, L] of [[frame(x0, z1, 0, 1), x1 - x0], [frame(x1, z0, 0, -1), x1 - x0], [frame(x0, z0, -1, 0), z1 - z0], [frame(x1, z1, 1, 0), z1 - z0]]) {
      fq(Tr, C.grey, fr, 1.0, L - 1.0, 20.6, 22.6, -0.03);
      for (let y = 20.85; y < 22.5; y += 0.3) fq(Mt, K.dark, fr, 1.0, L - 1.0, y - 0.03, y + 0.03, -0.05);
    }
    bxw(Tr, C.pent, -77, -63, yb, 22.3, -770, -756);
    bxw(Tr, C.cope, -77.05, -62.95, 22.3, 22.38, -770.05, -755.95);
    for (const [x, z] of [[-111, -748], [-111, -768], [-90, -740], [-75, -740], [-62, -748]]) { bxw(Mt, K.unit, x - 1.6, x + 1.6, yb, yb + 1.8, z - 1.1, z + 1.1); cyl(Mt, K.vent, 0.6, 0.6, 0.4, x, yb + 1.8, z, 10); }
    for (const [x, z] of [[-100, -747], [-96, -747], [-88, -747]]) cyl(Mt, K.vent, 0.5, 0.5, 2.2, x, yb, z, 10);
  }

  // ================================================================ service court: screen wall, gate, exhaust stacks
  {
    const zs = -723.0, xw = -114.0, h = 3.4;
    bxw(Bk, R.brick, xw, -106.4, -0.3, h, zs - 0.35, zs); bxw(Bk, R.brick, -101.4, -94.3, -0.3, h, zs - 0.35, zs);
    bxw(Bk, R.brick, xw, xw + 0.35, -0.3, h, -733.8, zs - 0.35);
    for (const [a, b, c, d] of [[xw - 0.05, -106.35, zs - 0.4, zs + 0.05], [-101.45, -94.3, zs - 0.4, zs + 0.05], [xw - 0.05, xw + 0.4, -733.8, zs - 0.4]])
      bxw(Tr, C.cope, a, b, h, h + 0.1, c, d);
    for (const x of [-106.4, -101.4]) bxw(Bk, R.brick, x - (x < -104 ? 0.25 : 0), x + (x < -104 ? 0 : 0.25), -0.3, h + 0.25, zs - 0.45, zs + 0.1);
    // sliding steel gate (closed)
    bxw(Mt, K.gate, -106.4, -101.4, 0.08, 2.95, zs - 0.2, zs - 0.14);
    for (let x = -106.1; x < -101.5; x += 0.6) bxw(Mt, K.dark, x - 0.04, x + 0.04, 0.08, 2.95, zs - 0.13, zs - 0.1);
    // concrete floor of the court
    bxw(Tr, C.conc, xw + 0.35, -94.3, -0.3, 0.05, -733.8, zs - 0.35);
    kit.collideBox((xw - 94.3) / 2, zs - 0.17, -94.3 - xw, 0.4, 0, 3.5);
    kit.collideBox(xw + 0.17, (-733.8 + zs) / 2, 0.4, zs + 733.8, 0, 3.5);
  }
  { // white steel frame holding five stainless exhaust stacks, against the service block
    const x0 = -98.6, x1 = -94.8, z0 = -733.4, z1 = -729.8, ft = 16.0, lv = [0.3, 4.2, 8.1, 12.0, 15.8];
    for (const x of [x0, x1]) for (const z of [z0, z1]) bxw(Mt, K.steel, x - 0.11, x + 0.11, 0, ft, z - 0.11, z + 0.11);
    for (const y of lv) {
      bxw(Mt, K.steel, x0, x1, y - 0.08, y + 0.08, z0 - 0.07, z0 + 0.07); bxw(Mt, K.steel, x0, x1, y - 0.08, y + 0.08, z1 - 0.07, z1 + 0.07);
      bxw(Mt, K.steel, x0 - 0.07, x0 + 0.07, y - 0.08, y + 0.08, z0, z1); bxw(Mt, K.steel, x1 - 0.07, x1 + 0.07, y - 0.08, y + 0.08, z0, z1);
    }
    for (let i = 0; i < 4; i++) {
      const ya = lv[i], yb = lv[i + 1];
      beam(Mt, K.steel, [x0, ya, z1], [x1, yb, z1], 0.08, 0.08, [0, 0, 1]); beam(Mt, K.steel, [x1, ya, z1], [x0, yb, z1], 0.08, 0.08, [0, 0, 1]);
      beam(Mt, K.steel, [x0, ya, z0], [x0, yb, z1], 0.08, 0.08, [1, 0, 0]); beam(Mt, K.steel, [x0, ya, z1], [x0, yb, z0], 0.08, 0.08, [1, 0, 0]);
    }
    for (const [x, z, top] of [[-97.7, -732.5, 24.6], [-96.5, -732.6, 25.4], [-95.6, -731.9, 24.2], [-97.4, -730.7, 23.6], [-96.0, -730.6, 24.9]]) {
      cyl(Mt, K.stain, 0.42, 0.42, top, x, 0, z, 12, true);
      cyl(Mt, K.stain, 0.47, 0.47, 0.3, x, top - 0.3, z, 12, true);
      cyl(Mt, K.dark, 0.4, 0.4, 0.02, x, top - 0.25, z, 12);
    }
    kit.collideBox((x0 + x1) / 2, (z0 + z1) / 2, x1 - x0 + 0.3, z1 - z0 + 0.3, 0, 16);
  }

  // ================================================================ the Upwells plaza (north-east of the entrance)
  {
    const PX = -10.8, PZ = -779.8, RW = 8.0, TH = 0.46, YW = 0.44, YC = 0.56;
    const at = (r, a, y) => [PX + Math.cos(a) * r, y, PZ + Math.sin(a) * r];
    // brick paving, in rings so the ground warp is followed
    { const rs = [0, 2.3, 4.6, 6.6, RW + TH / 2 + 0.25], N = 36, yp = 0.07; Bk.col = R.pave;
      for (let j = 0; j + 1 < rs.length; j++) for (let i = 0; i < N; i++) {
        const a0 = i / N * Math.PI * 2, a1 = (i + 1) / N * Math.PI * 2;
        if (j === 0) tri(Bk, at(0, 0, yp), at(rs[1], a0, yp), at(rs[1], a1, yp), [0, 1, 0]);
        else quad(Bk, at(rs[j], a0, yp), at(rs[j + 1], a0, yp), at(rs[j + 1], a1, yp), at(rs[j], a1, yp), [0, 1, 0]);
      } }
    // seat wall in three arcs, with ball-topped piers at the openings (west to the walk, north, east)
    const opens = [Math.PI, Math.PI * 1.5, 0], half = (1.4 + 0.42) / RW;
    const arcs = [];
    for (let k = 0; k < 3; k++) { const a = opens[k] + half; let b = opens[(k + 1) % 3] - half; while (b < a) b += Math.PI * 2; arcs.push([a, b]); }
    const ri = RW - TH / 2, ro = RW + TH / 2, ci = ri - 0.08, co = ro + 0.08;
    for (const [a, b] of arcs) {
      const n = Math.max(2, Math.ceil((b - a) / 0.2));
      for (let i = 0; i < n; i++) {
        const a0 = a + (b - a) * i / n, a1 = a + (b - a) * (i + 1) / n, am = (a0 + a1) / 2, out = [Math.cos(am), 0, Math.sin(am)], inn = [-out[0], 0, -out[2]];
        Bk.col = R.seat;
        quad(Bk, at(ro, a0, -0.2), at(ro, a1, -0.2), at(ro, a1, YW), at(ro, a0, YW), out);
        quad(Bk, at(ri, a0, -0.2), at(ri, a1, -0.2), at(ri, a1, YW), at(ri, a0, YW), inn);
        Tr.col = C.lime;
        quad(Tr, at(ci, a0, YC), at(co, a0, YC), at(co, a1, YC), at(ci, a1, YC), [0, 1, 0]);
        quad(Tr, at(co, a0, YW), at(co, a1, YW), at(co, a1, YC), at(co, a0, YC), out);
        quad(Tr, at(ci, a0, YW), at(ci, a1, YW), at(ci, a1, YC), at(ci, a0, YC), inn);
        quad(Tr, at(ci, a0, YW), at(ri, a0, YW), at(ri, a1, YW), at(ci, a1, YW), [0, -1, 0]);
        quad(Tr, at(ro, a0, YW), at(co, a0, YW), at(co, a1, YW), at(ro, a1, YW), [0, -1, 0]);
        const [cx, , cz] = at(RW, am, 0); kit.collideBox(cx, cz, 0.6, (a1 - a0) * RW + 0.05, am, 0.56);
      }
    }
    for (const o of opens) for (const s of [-1, 1]) {
      const a = o + s * half, [x, , z] = at(RW, a, 0), ry = -a;
      add(Bk, new THREE.BoxGeometry(0.8, 0.85, 0.8).rotateY(ry).translate(x, 0.425 - 0.2, z), R.seat);
      add(Tr, new THREE.BoxGeometry(0.98, 0.16, 0.98).rotateY(ry).translate(x, 0.73, z), C.lime);
      add(Tr, new THREE.CylinderGeometry(0.33, 0.62, 0.3, 4, 1).rotateY(Math.PI / 4 + ry).translate(x, 0.96, z), C.lime);
      add(Tr, new THREE.CylinderGeometry(0.13, 0.16, 0.12, 8).translate(x, 1.17, z), C.lime);
      add(Tr, new THREE.SphereGeometry(0.27, 9, 7).translate(x, 1.48, z), C.lime);
      kit.collideBox(x, z, 0.85, 0.85, -ry, 1.6);
    }
    // fountain basin: limestone curb, water, a dark grate over the far half
    lathe(Tr, C.lime, [[1.45, -0.1], [1.45, 0.27], [1.5, 0.31], [1.9, 0.31], [1.97, 0.26], [1.97, -0.1]], PX, 0, PZ, 28);
    add(Gl, new THREE.CircleGeometry(1.46, 28).rotateX(-Math.PI / 2).translate(PX, 0.14, PZ), G.water);
    { Mt.col = K.grate; const n = 12, r0 = 0.66, r1 = 1.44, y = 0.2;
      for (let i = 0; i < n; i++) { const a0 = Math.PI * (0.25 + i / n), a1 = Math.PI * (0.25 + (i + 1) / n);
        quad(Mt, at(r0, a0, y), at(r1, a0, y), at(r1, a1, y), at(r0, a1, y), [0, 1, 0]); }
      for (let i = 0; i <= n; i++) { const a = Math.PI * (0.25 + i / n); beam(Mt, K.dark, at(r0, a, y + 0.03), at(r1, a, y + 0.03), 0.05, 0.05); }
      for (const r of [0.92, 1.18]) for (let i = 0; i < n; i++) { const a0 = Math.PI * (0.25 + i / n), a1 = Math.PI * (0.25 + (i + 1) / n); beam(Mt, K.dark, at(r, a0, y + 0.03), at(r, a1, y + 0.03), 0.04, 0.05); } }
    // a rill north from the basin: a small stepped pool, then a narrow channel to the edge of the plaza
    { const x0 = PX - 0.8, x1 = PX + 0.8, za = PZ - 1.85, zb = PZ - 3.7;
      bxw(Tr, C.lime, x0 - 0.3, x0, -0.1, 0.27, zb - 0.3, za); bxw(Tr, C.lime, x1, x1 + 0.3, -0.1, 0.27, zb - 0.3, za);
      bxw(Tr, C.lime, x0, x1, -0.1, 0.27, zb - 0.3, zb);
      bxw(Tr, C.lime, x0, x1, -0.1, 0.12, za - 0.6, za);                    // the step down from the basin
      Gl.col = G.water; quad(Gl, [x0, 0.1, zb], [x1, 0.1, zb], [x1, 0.1, za - 0.6], [x0, 0.1, za - 0.6], [0, 1, 0]);
      const zc = PZ - 7.5;
      bxw(Tr, C.lime, PX - 0.38, PX - 0.2, -0.1, 0.13, zc, zb - 0.3); bxw(Tr, C.lime, PX + 0.2, PX + 0.38, -0.1, 0.13, zc, zb - 0.3);
      quad(Gl, [PX - 0.2, 0.09, zc], [PX + 0.2, 0.09, zc], [PX + 0.2, 0.09, zb - 0.3], [PX - 0.2, 0.09, zb - 0.3], [0, 1, 0]); }
    // Upwells: a dark bronze column flaring upward on a drum, crowned by an openwork knot ball
    lathe(Mt, K.bronze, [[0.01, 0.1], [0.66, 0.1], [0.66, 0.58], [0.54, 0.63], [0.38, 0.66], [0.36, 1.2], [0.47, 3.35], [0.34, 3.45], [0.2, 3.56], [0.2, 3.78], [0.01, 3.79]], PX, 0, PZ, 14);
    { const yc = 4.38, rb = 0.6;
      add(Mt, new THREE.SphereGeometry(0.4, 10, 8).translate(PX, yc, PZ), K.dark);
      const axes = [[1, 0.35, 0], [0, 0.35, 1], [1, 0.35, 1], [1, 0.35, -1], [0.3, 1, 0.2], [-0.4, 0.6, 0.9], [0.8, -0.5, 0.5]];
      for (const a of axes) {
        const g = new THREE.TorusGeometry(rb, 0.105, 4, 20);
        g.applyMatrix4(new THREE.Matrix4().lookAt(new V3(0, 0, 0), new V3(...a).normalize(), new V3(0, 1, 0.001)));
        add(Mt, g.translate(PX, yc, PZ), K.bronze);
      }
    }
    kit.collideCircle(PX, PZ, 1.97, 0.35); kit.collideCircle(PX, PZ, 0.62, 5.4);
  }

  // ================================================================ collision on the footprint
  const fp = kit.footprint('r8840903');
  if (fp) for (const p of fp.parts) kit.collidePoly(p.outer, 20);

  // ---------------------------------------------------------------- materials and meshes
  const brick = kit.material({ color: '#ffffff', kind: 0, vertexColors: true });
  const trim = kit.material({ color: '#ffffff', kind: 2, rough: 0.72, vertexColors: true });
  const glass = kit.material({ color: '#ffffff', kind: 4, vertexColors: true });
  const metal = kit.material({ color: '#ffffff', kind: 5, rough: 0.42, metal: 0.6, vertexColors: true });
  const fin = (M) => {
    for (const [col, T] of Object.entries(M.t)) {
      if (!T.length) continue;
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(T, 3)); g.computeVertexNormals();
      kit.tint(g, col); M.g.push(g);
    }
    for (const g of M.g) if (!g.attributes.normal) g.computeVertexNormals();
    return M.g;
  };
  const group = new THREE.Group();
  group.add(kit.merge(fin(Bk), brick), kit.merge(fin(Tr), trim), kit.merge(fin(Gl), glass), kit.merge(fin(Mt), metal));
  return { object: group };
}
