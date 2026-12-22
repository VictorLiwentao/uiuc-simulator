// Burrill Hall, Morrill Hall and the Medical Sciences Building: the School of Molecular and Cellular Biology's row
// between Mathews and Goodwin avenues, modelled from Street View captures, a Commons photo of each hall, the 1959
// Burrill dedication booklet (photo and floor plans) and the Henneman photo of the Medical Sciences Building.
//  - Burrill Hall (dedicated 1959): a six-storey red-brick bar with two wings running north (the library stack wing on
//    Mathews and a later laboratory wing). Paired white double-hung windows in a steady rhythm, a plain brick base
//    storey under a black fascia band, a light coping, a long set-back ribbed penthouse. The library corner has a
//    ground-floor band of grey vertical fins; the south entrance is a deep glazed recess over a stepped landing, with
//    a ramp, pipe rails and a concrete planter; the laboratory wing roof carries air handlers, ducts and stacks.
//  - Morrill Hall: a seven-storey block on Goodwin. Wide brick piers alternate with silver-mullioned curtain walls
//    (navy spandrels, grey glass); a dark louvred mechanical band runs round the top under a white coping. The Goodwin
//    front is brick round a projecting glass stair tower with the stairs showing through, flanked by narrow glazed
//    strips, over an entrance podium with steps, rails and hedges. A two-storey brick link on piers bridges the
//    walkway to Burrill, a white glazed bridge on a round column crosses the service drive south to the Chemical and
//    Life Sciences Laboratory, a raised loading dock with rails sits on the drive, bike racks line the walkway.
//  - Medical Sciences Building (1970s): orange-red brick. The tall north block has a recessed glazed loggia behind
//    brick piers and pale concrete panels, two rows of narrow windows and a crown of tall white-framed slot bays; the
//    lower south block has two projecting brick towers, a concrete string band over slit windows, louvres and a corner
//    oriel; the raised Mathews entrance has steps and rails; a brick penthouse and chimney sit on the roof, a
//    loading dock with a dark canopy on the east side. (The bronze hand on the lawn is in north-east-art.js.)
// The north sides of Burrill and the east sides of the Medical Sciences Building were not well photographed and
// continue the same language. Local frame: the three OSM outlines share a ~1 deg turn, so the group is rotated.
import { drawDoor } from './door-kit.js';
export const meta = { name: 'Burrill, Morrill and Medical Sciences', osm: ['w137759344', 'w137759342', 'w137759336'] };

export function build(kit) {
  const { THREE } = kit;
  const V3 = THREE.Vector3, V2 = THREE.Vector2;
  const PHI = 0.0168, OX = 200, OZ = -160, cP = Math.cos(PHI), sP = Math.sin(PHI);
  const W = (x, z) => [OX + x * cP + z * sP, OZ - x * sP + z * cP];
  const colBox = (x0, x1, z0, z1, h) => { const [cx, cz] = W((x0 + x1) / 2, (z0 + z1) / 2); kit.collideBox(cx, cz, x1 - x0, z1 - z0, -PHI, h); };
  const shrub = (x, z, h, w, tint) => { const [X, Z] = W(x, z); kit.shrub(X, 0, Z, h, w, tint); };
  const tree = (x, z, h, kind) => { const [X, Z] = W(x, z); kit.tree(X, 0, Z, h, kind); };

  // ---------------------------------------------------------------- colours (vertex tints)
  const BR = { bur: '#71402f', burIn: '#52302a', msb: '#733f32', msbIn: '#55302a', mor: '#724638', morIn: '#55352d' };
  const C = { conc: '#c6c0b4', lime: '#d6cfbf', white: '#eceae4', black: '#232325', roof: '#6d6c68', soffit: '#d8d3c9', soil: '#3f3428', panel: '#cdc6b8', pave: '#aaa59b' };
  const G = { dark: '#1d262b', mor: '#3a4954', loggia: '#20282d' };
  const M = { alu: '#c3c6c6', navy: '#2c3546', louv: '#353a3f', blade: '#545b61', bronze: '#2e2925', black: '#1d1d1f', grey: '#9a9ea1', rail: '#aeb1b1', bin: '#3d4a3c', art: '#4f3b2b', dock: '#2a2b2d', unit: '#b4b6b4' };

  // ---------------------------------------------------------------- buckets and low-level helpers
  const mk = (col) => ({ g: [], t: {}, col });
  const Bk = mk(BR.bur), Cn = mk(C.conc), Gl = mk(G.dark), Mt = mk(M.alu);
  const add = (M, g) => { kit.tint(g, M.col); M.g.push(g); return g; };
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const crs = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  function tri(M, a, b, c, hint) {
    const T = M.t[M.col] || (M.t[M.col] = []);
    if (hint && dot(crs(sub(b, a), sub(c, a)), hint) < 0) T.push(...a, ...c, ...b); else T.push(...a, ...b, ...c);
  }
  function quad(M, a, b, c, d, hint) { tri(M, a, b, c, hint); tri(M, a, c, d, hint); }
  const bx = (M, x0, x1, y0, y1, z0, z1) => add(M, kit.box(x1 - x0, y1 - y0, z1 - z0, (x0 + x1) / 2, y0, (z0 + z1) / 2));
  const cyl = (M, r0, r1, h, x, y, z, seg = 10, open = false) => add(M, kit.cyl(r0, r1, h, x, y, z, seg, open));
  function beam(M, p, q, a, b, up = [0, 1, 0]) {
    const P = new V3(...p), Q = new V3(...q), L = P.distanceTo(Q);
    const g = new THREE.BoxGeometry(a, b, L);
    g.applyMatrix4(new THREE.Matrix4().lookAt(P, Q, new V3(...up)));
    g.translate((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2); add(M, g);
  }
  const roofQ = (M, x0, x1, z0, z1, y) => quad(M, [x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1], [0, 1, 0]);

  // A facade plane: origin (px,pz) is its left end seen from outside, (nx,nz) the outward normal, u runs along it.
  // Depth 'dep' is measured inward from the face; negative = in front of it.
  function frame(px, pz, nx, nz) {
    const dx = nz, dz = -nx;
    const m = new THREE.Matrix4().makeBasis(new V3(dx, 0, dz), new V3(0, 1, 0), new V3(nx, 0, nz)).setPosition(px, 0, pz);
    return { m, n: [nx, 0, nz], d: [dx, 0, dz], P: (u, y, dep = 0) => [px + dx * u - nx * dep, y, pz + dz * u - nz * dep] };
  }
  // the four outward frames of an axis-aligned rectangle: [south, east, north, west] with their lengths
  const rectFrames = (x0, x1, z0, z1) => [
    [frame(x0, z1, 0, 1), x1 - x0], [frame(x1, z1, 1, 0), z1 - z0], [frame(x1, z0, 0, -1), x1 - x0], [frame(x0, z0, -1, 0), z1 - z0]];
  function fbx(M, fr, u0, u1, y0, y1, d0, d1) {
    const g = new THREE.BoxGeometry(u1 - u0, y1 - y0, d1 - d0);
    g.translate((u0 + u1) / 2, (y0 + y1) / 2, -(d0 + d1) / 2); g.applyMatrix4(fr.m); return add(M, g);
  }
  const fquad = (M, fr, u0, u1, y0, y1, dep) => quad(M, fr.P(u0, y0, dep), fr.P(u1, y0, dep), fr.P(u1, y1, dep), fr.P(u0, y1, dep), fr.n);
  const hquad = (M, fr, u0, u1, y, d0, d1, dir) => quad(M, fr.P(u0, y, d0), fr.P(u1, y, d0), fr.P(u1, y, d1), fr.P(u0, y, d1), [0, dir, 0]);
  // side face of a slab in facade space at u, between depths d0..d1, facing +d (s=1) or -d (s=-1)
  const squad = (M, fr, u, y0, y1, d0, d1, s) => quad(M, fr.P(u, y0, d0), fr.P(u, y1, d0), fr.P(u, y1, d1), fr.P(u, y0, d1), [fr.d[0] * s, 0, fr.d[2] * s]);
  // vertical fin: proud face at d0, sides back to d1 (d0 < d1)
  function ufin(M, fr, u0, u1, y0, y1, d0, d1) { fquad(M, fr, u0, u1, y0, y1, d0); squad(M, fr, u0, y0, y1, d0, d1, -1); squad(M, fr, u1, y0, y1, d0, d1, 1); }
  // horizontal fin: proud face at d0, top and bottom back to d1
  function hfin(M, fr, u0, u1, y0, y1, d0, d1) { fquad(M, fr, u0, u1, y0, y1, d0); hquad(M, fr, u0, u1, y1, d0, d1, 1); hquad(M, fr, u0, u1, y0, d0, d1, -1); }
  // brick wall plane at depth dep with real openings: reveals D deep in the current brick colour, glass at the back
  function wallAt(fr, u0, u1, y0, y1, dep, holes) {
    if (holes.some(h => h.y0 <= y0 + 1e-6)) y0 -= 0.06;      // doors standing on the ground: keep holes inside the outline
    const sh = new THREE.Shape([new V2(u0, y0), new V2(u1, y0), new V2(u1, y1), new V2(u0, y1)]);
    for (const h of holes) sh.holes.push(new THREE.Path([new V2(h.u0, h.y0), new V2(h.u1, h.y0), new V2(h.u1, h.y1), new V2(h.u0, h.y1)]));
    const g = new THREE.ShapeGeometry(sh); g.translate(0, 0, -dep); g.applyMatrix4(fr.m); add(Bk, g);
    for (const h of holes) {
      const p = [[h.u0, h.y0], [h.u1, h.y0], [h.u1, h.y1], [h.u0, h.y1]], cu = (h.u0 + h.u1) / 2, cy = (h.y0 + h.y1) / 2;
      for (let i = 0; i < 4; i++) {
        const a = p[i], b = p[(i + 1) % 4], mu = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
        quad(Bk, fr.P(a[0], a[1], dep), fr.P(b[0], b[1], dep), fr.P(b[0], b[1], dep + h.D), fr.P(a[0], a[1], dep + h.D),
          [fr.d[0] * (cu - mu), cy - my, fr.d[2] * (cu - mu)]);
      }
      if (h.g !== null) { Gl.col = h.g || G.dark; fquad(Gl, fr, h.u0, h.u1, h.y0, h.y1, dep + h.D); }
    }
  }
  // flat parapet coping all along a face
  const coping = (fr, L, y, col = C.lime, h = 0.32, out = 0.1) => { Cn.col = col; fbx(Cn, fr, -out, L + out, y - 0.02, y + h, -out, 0.32); };
  // simple frame round an opening (border t, optional centre mullion and transom), in bucket M at depth dep
  function frameIn(M, fr, h, dep, t, o = {}) {
    const q = (a, b, c, e) => fquad(M, fr, a, b, c, e, dep);
    q(h.u0, h.u0 + t, h.y0, h.y1); q(h.u1 - t, h.u1, h.y0, h.y1); q(h.u0 + t, h.u1 - t, h.y0, h.y0 + t); q(h.u0 + t, h.u1 - t, h.y1 - t, h.y1);
    if (o.mull) for (const um of o.mull) q(um - o.mw / 2, um + o.mw / 2, h.y0 + t, h.y1 - t);
    if (o.tr) for (const yt of o.tr) q(h.u0 + t, h.u1 - t, yt - 0.035, yt + 0.035);
  }
  // aluminium doors (door-kit.js) round u, their glass at depth dep
  const doorway = (fr, u, dep, o) => drawDoor(o, u, dep, (role, ...r) => { if (role === 'glass') { Gl.col = G.dark; fquad(Gl, fr, ...r.slice(0, 5)); } else { Mt.col = role === 'pull' ? M.louv : M.alu; fbx(Mt, fr, ...r); } });
  // pipe railing from p to q (local x,z) at height y0, top rail at y0 + h, posts every ~1.6 m
  function rail(p, q, y0 = 0, h = 0.95, y1 = y0) {
    Mt.col = M.rail;
    const L = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.max(1, Math.round(L / 1.6));
    beam(Mt, [p[0], y0 + h, p[1]], [q[0], y1 + h, q[1]], 0.05, 0.05);
    beam(Mt, [p[0], y0 + h * 0.5, p[1]], [q[0], y1 + h * 0.5, q[1]], 0.04, 0.04);
    for (let i = 0; i <= n; i++) { const t = i / n; bx(Mt, p[0] + (q[0] - p[0]) * t - 0.025, p[0] + (q[0] - p[0]) * t + 0.025, 0, y0 + (y1 - y0) * t + h, p[1] + (q[1] - p[1]) * t - 0.025, p[1] + (q[1] - p[1]) * t + 0.025); }
  }

  // =================================================================== BURRILL HALL
  // bar x -42.4..39.2, z -50.9..-32.2; library wing x -42.4..-21.8 to z -74.2; laboratory wing x 3.4..32.9 to z -77.9
  {
    const BH = 21.0, BF = [4.3, 7.65, 11.0, 14.35, 17.7], BAND0 = 3.72, BAND1 = 4.32;
    // paired white double-hung windows (two units side by side), limestone sill
    function win(fr, holes, u, y0, w = 2.5, h = 1.75) {
      const H = { u0: u - w / 2, u1: u + w / 2, y0, y1: y0 + h, D: 0.2 };
      holes.push(H);
      Cn.col = C.white;
      frameIn(Cn, fr, H, 0.16, 0.08, { mull: w > 1.8 ? [u] : [], mw: 0.13, tr: [y0 + h * 0.52] });
      Cn.col = C.lime;
      hquad(Cn, fr, H.u0 - 0.05, H.u1 + 0.05, y0, -0.07, 0.02, 1); fquad(Cn, fr, H.u0 - 0.05, H.u1 + 0.05, y0 - 0.07, y0, -0.07);
    }
    // a face: window columns (u), floors to fill (indices into BF, -1 = small ground-floor window), extra ground holes
    function face(fr, L, cols, floors, ground = [], w = 2.5) {
      const up = [], gr = [];
      for (const u of cols) for (const k of floors) {
        if (k < 0) win(fr, gr, u, 1.15, w, 1.6); else win(fr, up, u, BF[k] + 0.9, w);
      }
      Bk.col = BR.bur;
      wallAt(fr, 0, L, BAND1 - 0.02, BH, 0, up);
      wallAt(fr, 0, L, 0, BAND0 + 0.02, 0, gr.concat(ground));
      Cn.col = C.black; fbx(Cn, fr, -0.12, L + 0.12, BAND0, BAND1, -0.12, 0.05);
      Mt.col = M.alu; fbx(Mt, fr, -0.13, L + 0.13, BAND1, BAND1 + 0.06, -0.13, 0.05);
      coping(fr, L, BH);
    }
    // grey vertical fins over the library's ground-floor glazing
    function fins(fr, u0, u1) {
      Mt.col = M.grey;
      for (let u = u0 + 0.3; u < u1 - 0.2; u += 0.62) ufin(Mt, fr, u - 0.05, u + 0.05, 0.4, 3.55, -0.22, 0.38);
      Mt.col = M.alu; hfin(Mt, fr, u0, u1, 3.48, 3.62, -0.24, 0.0);
    }
    const lib = (u0, u1) => ({ u0, u1, y0: 0.4, y1: 3.6, D: 0.4 });
    const pitch = 4.08, row = (c, n) => Array.from({ length: n }, (_, i) => c + (i - (n - 1) / 2) * pitch);

    // south front: library (fins), main entrance, regular windows, doors under the Morrill link
    {
      const fr = frame(-42.4, -32.2, 0, 1), L = 81.6;
      const ent = { u0: 15.6, u1: 21.6, y0: 0.75, y1: 3.6, D: 2.3, g: null }, door = { u0: 61.9, u1: 65.9, y0: 0, y1: 2.9, D: 0.5 };
      face(fr, L, row(40.8, 20), [0, 1, 2, 3, 4], [lib(0.6, 13.6), ent, door]);
      fins(fr, 0.6, 13.6);
      // entrance recess: storefront at the back, a black sign panel over the doors, concrete soffit
      const d = 2.3;
      Gl.col = G.dark; fquad(Gl, fr, ent.u0, ent.u1, 0.75, 3.6, d);
      Mt.col = M.alu; frameIn(Mt, fr, { u0: ent.u0, u1: ent.u1, y0: 0.75, y1: 3.6 }, d - 0.05, 0.1, { mull: [16.9, 20.3], mw: 0.08, tr: [2.95] });
      doorway(fr, 18.6, d - 0.06, { w: 3.32, h: 2.18, y0: 0.75, leaf: 2.12, pull: 'bar' });
      Mt.col = M.black; fquad(Mt, fr, 16.5, 20.7, 3.0, 3.5, d - 0.09);
      Cn.col = C.soffit; hquad(Cn, fr, ent.u0, ent.u1, 3.58, 0, d, -1);
      doorway(fr, 63.9, 0.44, { w: 4.0, h: 2.9, leaf: 2.3, pull: 'bar' });
      // stepped landing, ramp east along the front, pipe rails, concrete planter
      const x0 = -42.4 + 13.2, x1 = -42.4 + 25.0, zf = -32.2;
      Cn.col = C.conc; bx(Cn, x0, x1, 0, 0.75, zf, zf + 3.4);
      for (let i = 1; i <= 4; i++) bx(Cn, x0, x1 - 3.0, 0, 0.75 - i * 0.18, zf + 3.4, zf + 3.4 + i * 0.36);
      const r0 = x1, r1 = x1 + 9.5;                      // ramp down to the east, against the wall
      quad(Cn, [r0, 0.75, zf], [r1, 0.02, zf], [r1, 0.02, zf + 2.0], [r0, 0.75, zf + 2.0], [0, 1, 0]);
      quad(Cn, [r0, 0, zf + 2.0], [r1, 0, zf + 2.0], [r1, 0.02, zf + 2.0], [r0, 0.75, zf + 2.0], [0, 0, 1]);
      rail([r0, zf + 1.95], [r1, zf + 1.95], 0.75, 0.95, 0.02);
      rail([x1 - 3.0, zf + 3.35], [x1, zf + 3.35], 0.75, 0.95);
      rail([x1 - 3.0, zf + 3.4], [x1 - 3.0, zf + 4.8], 0.75, 0.95, 0.03);
      Cn.col = C.conc; bx(Cn, r1 + 0.5, r1 + 6.5, 0, 0.85, zf + 0.3, zf + 3.0);
      Cn.col = C.soil; bx(Cn, r1 + 0.7, r1 + 6.3, 0.85, 0.9, zf + 0.5, zf + 2.8);
      shrub(r1 + 2.0, zf + 1.6, 1.0, 1.5); shrub(r1 + 4.8, zf + 1.6, 1.1, 1.6);
      colBox(x0, x1, zf, zf + 4.8, 0.75); colBox(r0, r1, zf, zf + 2.0, 0.5); colBox(r1 + 0.5, r1 + 6.5, zf + 0.3, zf + 3.0, 0.85);
      // a cable reel left by the doors (the Commons photo) is skipped; a few foundation shrubs east of the planter
      for (const x of [3, 7, 11, 14]) shrub(x, zf + 1.0, 1.0, 1.5);
    }
    // west front on Mathews: the blank library-stack wall, two window columns near the south corner, fins below
    {
      const fr = frame(-42.4, -74.2, -1, 0);
      face(fr, 42.0, [30.5, 37.5], [0, 1, 2, 3, 4], [lib(12.0, 41.4)], 1.3);
      fins(fr, 12.0, 41.4);
    }
    // library wing: north end and inner (east) side, sparse windows
    { const fr = frame(-21.8, -74.2, 0, -1); face(fr, 20.6, [6.5, 14.1], [1, 2, 3, 4], [], 1.3); }
    { const fr = frame(-21.8, -51.1, 1, 0); face(fr, 23.1, [5, 11.5, 18], [-1, 0, 1, 2, 3, 4], [], 1.3); }
    // north side of the bar between the wings
    { const fr = frame(3.4, -51.1, 0, -1); face(fr, 25.2, row(12.6, 6), [-1, 0, 1, 2, 3, 4]); }
    // laboratory wing: west, north and east sides
    { const fr = frame(3.4, -77.9, -1, 0); face(fr, 26.8, row(13.4, 6), [-1, 0, 1, 2, 3, 4]); }
    { const fr = frame(32.9, -77.9, 0, -1); face(fr, 29.5, row(14.75, 7), [-1, 0, 1, 2, 3, 4]); }
    { const fr = frame(32.9, -50.9, 1, 0); face(fr, 27.0, row(13.5, 6), [-1, 0, 1, 2, 3, 4]); }
    // east end of the bar
    { const fr = frame(39.2, -50.9, 0, -1); face(fr, 6.3, [3.15], [-1, 0, 1, 2, 3, 4]); }
    { const fr = frame(39.2, -32.2, 1, 0); face(fr, 18.7, row(9.35, 4), [-1, 0, 1, 2, 3, 4]); }

    // roofs
    Cn.col = C.roof;
    roofQ(Cn, -42.4, 39.2, -50.9, -32.2, BH + 0.05); roofQ(Cn, -42.4, -21.8, -74.2, -50.9, BH + 0.05); roofQ(Cn, 3.4, 32.9, -77.9, -50.9, BH + 0.05);
    // the long ribbed penthouse set back on the bar (1959 photo), with an overhanging cap
    {
      const px0 = -16, px1 = 31, pz0 = -47.2, pz1 = -37.6, ph = BH + 4.0;
      Mt.col = M.grey; bx(Mt, px0, px1, BH, ph, pz0, pz1);
      for (const [fr, L] of rectFrames(px0, px1, pz0, pz1)) for (let u = 0.5; u < L - 0.3; u += 0.9) { Mt.col = '#86898c'; ufin(Mt, fr, u - 0.05, u + 0.05, BH + 0.2, ph - 0.25, -0.1, 0); }
      Cn.col = C.lime; bx(Cn, px0 - 0.45, px1 + 0.45, ph, ph + 0.35, pz0 - 0.45, pz1 + 0.45);
      Mt.col = M.louv; for (const z of [pz0 - 0.01, pz1 + 0.01]) for (const x of [px0 + 3, px1 - 6]) { const g = kit.box(3, 1.6, 0.04, x + 1.5, BH + 1.2, z); add(Mt, g); }
    }
    // stair and lift penthouse on the library wing
    { Bk.col = BR.bur; bx(Bk, -36, -28.5, BH, BH + 3.2, -67.5, -60.5); Cn.col = C.lime; bx(Cn, -36.15, -28.35, BH + 3.2, BH + 3.45, -67.65, -60.35); }
    // laboratory wing mechanical deck: air handlers, ducts, exhaust fans and stacks
    {
      Mt.col = M.unit; bx(Mt, 6, 16, BH, BH + 2.6, -74, -66); bx(Mt, 19, 29.5, BH, BH + 2.3, -75, -68.5);
      Mt.col = M.grey; beam(Mt, [11, BH + 1.6, -66], [11, BH + 1.6, -56], 1.2, 1.0); beam(Mt, [24, BH + 1.4, -68.5], [24, BH + 1.4, -55], 1.0, 0.9);
      beam(Mt, [11, BH + 1.6, -56.5], [24, BH + 1.6, -56.5], 1.0, 0.9);
      for (const [x, z] of [[8, -60], [14, -60], [20, -61], [27, -60], [7, -54], [29, -54]]) { Mt.col = M.unit; cyl(Mt, 0.55, 0.6, 1.1, x, BH, z, 10); Mt.col = M.louv; cyl(Mt, 0.7, 0.55, 0.25, x, BH + 1.1, z, 10); }
      Mt.col = M.alu; for (const [x, z] of [[17, -64], [18.2, -64], [30.5, -73], [30.5, -71.5]]) cyl(Mt, 0.22, 0.22, 3.4, x, BH, z, 8);
      Mt.col = M.unit; bx(Mt, 8, 13, BH, BH + 1.4, -55, -52.5);
    }
    colBox(-42.4, 39.2, -50.9, -32.2, BH); colBox(-42.4, -21.8, -74.2, -50.9, BH); colBox(3.4, 32.9, -77.9, -50.9, BH);
  }

  // =================================================================== MORRILL HALL
  // main body x -7.5..62.2 (west part z -5.5..16.8, east part z -10.3..16.8); link to Burrill x 17.2..25.7;
  // bridge to CLSL x 15.8..19.0, z 16.8..41.8; connector to the Medical Sciences Building x -12.9..-7.5, z 3.5..8.2
  {
    const FL = [0, 4.0, 7.2, 10.4, 13.6, 16.8, 20.0], TOP = 23.2, LV = 26.2;
    // silver-mullioned curtain wall between brick returns: navy spandrels, grey glass, concrete base
    function curtain(fr, u0, u1, dep = 0.24, yb = 0.75, door = null) {   // door: { u, w, y1 }, no bars across it
      Bk.col = BR.morIn; squad(Bk, fr, u0, 0, TOP, 0, dep, 1); squad(Bk, fr, u1, 0, TOP, 0, dep, -1);
      Cn.col = C.conc; fquad(Cn, fr, u0, u1, 0, yb, dep - 0.08); hquad(Cn, fr, u0, u1, yb, dep - 0.08, dep, 1);
      Gl.col = G.mor; fquad(Gl, fr, u0, u1, yb, TOP, dep);
      Mt.col = M.navy; for (const f of FL) if (f > 0) fquad(Mt, fr, u0, u1, f - 0.55, f + 0.9, dep - 0.03);
      Mt.col = M.alu;
      const n = Math.max(1, Math.round((u1 - u0) / 1.2));
      for (let i = 0; i <= n; i++) { const u = u0 + (u1 - u0) * i / n; ufin(Mt, fr, Math.max(u0, u - 0.05), Math.min(u1, u + 0.05), door && Math.abs(u - door.u) < door.w / 2 + 0.06 ? door.y1 : yb, TOP, dep - 0.17, dep); }
      for (const f of FL.concat([TOP - 0.05])) if (f > 0) hfin(Mt, fr, u0, u1, f - 0.05, f + 0.05, dep - 0.11, dep);
      hfin(Mt, fr, u0, u1, yb, yb + 0.08, dep - 0.11, dep);
    }
    // a whole face from a list of sections: ['b', u0, u1, holes?] brick pier, ['c', u0, u1] curtain wall
    function face(fr, L, secs) {
      for (const s of secs) {
        if (s[0] === 'b') { Bk.col = BR.mor; wallAt(fr, s[1], s[2], 0, TOP, 0, s[3] || []); }
        else if (s[0] === 'c') curtain(fr, s[1], s[2], undefined, undefined, s[3]);
      }
      // the louvred mechanical band, alu sill, white coping
      Mt.col = M.louv; fquad(Mt, fr, -0.05, L + 0.05, TOP, LV, 0.06);
      Mt.col = M.blade; for (const y of [TOP + 0.75, TOP + 1.5, TOP + 2.25]) hfin(Mt, fr, -0.05, L + 0.05, y - 0.06, y + 0.06, -0.06, 0.06);
      Mt.col = M.alu; const n = Math.round(L / 1.2); for (let i = 0; i <= n; i++) { const u = L * i / n; ufin(Mt, fr, u - 0.05, u + 0.05, TOP, LV, -0.1, 0.06); }
      Mt.col = M.alu; fbx(Mt, fr, -0.12, L + 0.12, TOP - 0.06, TOP + 0.1, -0.14, 0.06);
      coping(fr, L, LV, C.white, 0.36, 0.14);
    }
    // south front on the service drive (entrance doors under the bridge)
    {
      const fr = frame(-7.5, 16.8, 0, 1), dr = { u0: 23.9, u1: 27.5, y0: 0, y1: 3.1, D: 0.3 }, wn = { u0: 24.2, u1: 27.2, y0: 4.6, y1: 9.6, D: 0.2 };
      face(fr, 69.7, [['b', 0, 3.0], ['c', 3.0, 12.6], ['b', 12.6, 16.0], ['c', 16.0, 22.6], ['b', 22.6, 29.0, [dr, wn]], ['c', 29.0, 38.6], ['b', 38.6, 42.0], ['c', 42.0, 51.6], ['b', 51.6, 55.0], ['c', 55.0, 64.6], ['b', 64.6, 69.7]]);
      Mt.col = M.alu; frameIn(Mt, fr, dr, 0.25, 0.09, { mull: [25.7], mw: 0.08, tr: [2.4] }); frameIn(Mt, fr, wn, 0.15, 0.08, { mull: [25.7], mw: 0.08, tr: [7.2] });
      // raised loading dock with a pipe rail, two dumpsters on the drive
      Cn.col = C.conc; bx(Cn, 29.5, 49, 0, 1.15, 16.8, 20.2);
      rail([29.5, 20.1], [49, 20.1], 1.15, 1.0); rail([49, 16.9], [49, 20.1], 1.15, 1.0);
      for (let i = 1; i <= 6; i++) bx(Cn, 27.2 + (i - 1) * 0.38, 29.5, 0, 1.15 - (i - 1) * 0.19, 17.0, 19.0);
      Mt.col = M.bin; bx(Mt, 35, 37.2, 0, 1.4, 21.0, 23.0); bx(Mt, 40, 42.2, 0, 1.4, 21.2, 23.2);
      Mt.col = '#8a4a2a'; bx(Mt, 45, 50.5, 0, 1.6, 21.4, 23.6);
      colBox(27.2, 49, 16.8, 20.2, 1.15); colBox(35, 37.2, 21.0, 23.0, 1.4); colBox(40, 42.2, 21.2, 23.2, 1.4); colBox(45, 50.5, 21.4, 23.6, 1.6);
    }
    // north fronts on the walkway (west part, the step, the east part behind the link)
    {
      const fr = frame(15.2, -5.5, 0, -1), dr = { u0: 15.4, u1: 18.2, y0: 0, y1: 3.0, D: 0.3 };
      face(fr, 22.7, [['b', 0, 3.0], ['c', 3.0, 10.2], ['b', 10.2, 13.4], ['c', 13.4, 15.0], ['b', 15.0, 22.7, [dr]]]);
      Mt.col = M.alu; frameIn(Mt, fr, dr, 0.25, 0.09, { mull: [16.8], mw: 0.08, tr: [2.4] });
    }
    { const fr = frame(15.2, -10.3, -1, 0); face(fr, 4.8, [['b', 0, 4.8]]); }
    { const fr = frame(62.2, -10.3, 0, -1); face(fr, 47.0, [['b', 0, 5.4], ['c', 5.4, 15.0], ['b', 15.0, 18.4], ['c', 18.4, 28.0], ['b', 28.0, 31.4], ['c', 31.4, 36.6], ['b', 36.6, 47.0]]); }
    // west end (facing the Medical Sciences Building): brick with a central glazed strip
    { const fr = frame(-7.5, -5.5, -1, 0); face(fr, 22.3, [['b', 0, 8.4], ['c', 8.4, 13.9], ['b', 13.9, 22.3]]); }
    // Goodwin front: brick, the projecting glass stair tower, narrow glazed strips, entrance podium
    {
      const fr = frame(62.2, 17, 1, 0);
      const DT = { u: 13.65, w: 2.6, y1: 3.4 }, DS = [{ u: 9.8, w: 1.9, y1: 3.4 }, { u: 17.5, w: 1.9, y1: 3.4 }];   // the ways in: through the stair tower and both glazed strips
      face(fr, 27.3, [['b', 0, 8.7], ['c', 8.7, 10.9, DS[0]], ['t', 10.9, 16.4], ['c', 16.4, 18.6, DS[1]], ['b', 18.6, 27.3]]);
      const t0 = 10.9, t1 = 16.4, pj = 0.95;
      Bk.col = BR.morIn; squad(Bk, fr, t0, 0, TOP, 0, 0.4, 1); squad(Bk, fr, t1, 0, TOP, 0, 0.4, -1);
      Cn.col = C.conc; fquad(Cn, fr, t0, t1, 0, 0.9, -pj); hquad(Cn, fr, t0, t1, 0.9, -pj, 0.4, 1);
      Gl.col = G.mor; fquad(Gl, fr, t0, t1, 0.9, TOP, -pj); squad(Gl, fr, t0, 0.9, TOP, -pj, 0, -1); squad(Gl, fr, t1, 0.9, TOP, -pj, 0, 1);
      Bk.col = BR.morIn; fquad(Bk, fr, t0, t1, 0.9, TOP, 0.4);          // back wall of the stair hall
      Mt.col = M.alu;
      for (const f of FL.slice(1).concat([TOP])) fbx(Mt, fr, t0 - 0.08, t1 + 0.08, f - 0.12, f + 0.14, -pj - 0.1, 0);
      fbx(Mt, fr, t0 - 0.08, t1 + 0.08, 0.75, 0.95, -pj - 0.1, 0);
      for (const u of [t0, t0 + 1.375, t0 + 2.75, t0 + 4.125, t1]) ufin(Mt, fr, u - 0.06, u + 0.06, Math.abs(u - DT.u) < DT.w / 2 ? DT.y1 : 0.9, TOP, -pj - 0.12, -pj + 0.02);
      for (const d of [-pj + 0.45]) for (const s of [0, 1]) ufin(Mt, fr, s ? t1 - 0.06 : t0, s ? t1 : t0 + 0.06, 0.9, TOP, d - 0.06, d + 0.06);
      Mt.col = M.black;                                               // the stair flights seen through the glass
      for (let k = 1; k < FL.length; k++) {
        const ya = FL[k - 1] + (k === 1 ? 0.9 : 0.15), yb = FL[k], ym = (ya + yb) / 2;
        beam(Mt, fr.P(t0 + 0.6, ya, 0.0), fr.P(t1 - 1.4, ym, 0.0), 0.16, 1.2);
        beam(Mt, fr.P(t1 - 1.4, ym, -0.1), fr.P(t0 + 0.6, yb, -0.1), 0.16, 1.2);
      }
      // doors: centre of the tower and both glazed strips
      doorway(fr, DT.u, -pj - 0.03, { w: DT.w, h: DT.y1 - 0.9, y0: 0.9, leaf: 2.2, pull: 'bar' });
      for (const d of DS) doorway(fr, d.u, 0.2, { w: d.w, h: d.y1 - 0.9, y0: 0.9, leaf: 2.2, pull: 'bar' });
      // podium: platform, central steps, rails, planter walls with hedges
      const X = 62.2;
      Cn.col = C.conc; bx(Cn, X, X + 3.6, 0, 0.9, 17 - 21.0, 17 - 6.3);
      for (let i = 1; i <= 5; i++) bx(Cn, X + 3.6, X + 3.6 + i * 0.34, 0, 0.9 - i * 0.18, 17 - 16.0, 17 - 11.3);
      rail([X + 3.55, 17 - 21.0], [X + 3.55, 17 - 16.0], 0.9); rail([X + 3.55, 17 - 11.3], [X + 3.55, 17 - 6.3], 0.9);
      rail([X + 3.6, 17 - 13.65], [X + 5.3, 17 - 13.65], 0.9, 0.95, 0.0);
      rail([X, 17 - 21.0], [X + 3.6, 17 - 21.0], 0.9); rail([X, 17 - 6.3], [X + 3.6, 17 - 6.3], 0.9);
      Cn.col = C.conc; bx(Cn, X + 0.3, X + 4.5, 0, 0.75, 17 - 27.0, 17 - 21.5); bx(Cn, X + 0.3, X + 4.5, 0, 0.75, 17 - 5.8, 17 - 0.3);
      Cn.col = C.soil; bx(Cn, X + 0.5, X + 4.3, 0.75, 0.8, 17 - 26.8, 17 - 21.7); bx(Cn, X + 0.5, X + 4.3, 0.75, 0.8, 17 - 5.6, 17 - 0.5);
      for (const z of [-9.0, -6.5, -4.0, 12.5, 15.0]) shrub(X + 2.4, z, 1.15, 1.7, [0.85, 0.95, 0.85]);
      colBox(X, X + 5.3, 17 - 27.0, 17 - 0.3, 0.9);
    }
    // the two-storey link to Burrill: brick corridor on piers over the walkway, ribbon windows
    {
      const x0 = 17.2, x1 = 25.7, z0 = -32.2, z1 = -10.3, yb = 3.9, yt = 8.4;
      Bk.col = BR.mor;
      for (const z of [z0, -21.7, z1 - 0.9]) for (const x of [x0, x1 - 0.9]) { bx(Bk, x, x + 0.9, 0, yb, z, z + 0.9); colBox(x, x + 0.9, z, z + 0.9, yb); }
      Cn.col = C.soffit; bx(Cn, x0, x1, yb - 0.22, yb, z0, z1);
      for (const [fr, L] of [[frame(x0, z0, -1, 0), z1 - z0], [frame(x1, z1, 1, 0), z1 - z0]]) {
        Cn.col = C.conc; fbx(Cn, fr, 0, L, yb - 0.3, yb + 0.05, -0.08, 0.2);
        const rb = { u0: 0.9, u1: L - 0.9, y0: 5.0, y1: 7.3, D: 0.18 };
        Bk.col = BR.mor; wallAt(fr, 0, L, yb + 0.05, yt, 0, [rb]);
        Mt.col = M.alu; frameIn(Mt, fr, rb, 0.13, 0.07, { mull: Array.from({ length: 13 }, (_, i) => rb.u0 + (rb.u1 - rb.u0) * (i + 1) / 14), mw: 0.07 });
        coping(fr, L, yt, C.lime, 0.28, 0.08);
      }
      Cn.col = C.roof; roofQ(Cn, x0, x1, z0, z1, yt + 0.05);
    }
    // the white glazed bridge on a round column to the Chemical and Life Sciences Laboratory
    {
      const x0 = 15.8, x1 = 19.0, z0 = 16.8, z1 = 41.8, yd = 5.6;
      Cn.col = C.white; bx(Cn, x0, x1, yd, yd + 0.8, z0, z1); bx(Cn, x0 - 0.05, x1 + 0.05, 9.4, 10.05, z0, z1);
      cyl(Cn, 0.5, 0.5, yd, (x0 + x1) / 2, 0, 27.0, 16); colBox(x0 + 0.9, x1 - 0.9, 26.5, 27.5, yd);
      for (const [fr, L] of [[frame(x0, z0, -1, 0), z1 - z0], [frame(x1, z1, 1, 0), z1 - z0]]) {
        Gl.col = G.mor; fquad(Gl, fr, 0, L, yd + 0.8, 9.4, 0.12);
        Mt.col = M.alu; for (let u = 0; u <= L + 0.01; u += L / 16) ufin(Mt, fr, Math.max(0, u - 0.05), Math.min(L, u + 0.05), yd + 0.8, 9.4, -0.02, 0.12);
        hfin(Mt, fr, 0, L, 7.7, 7.78, -0.02, 0.12);
      }
    }
    // the low connector to the Medical Sciences Building
    {
      const x0 = -12.9, x1 = -7.5, z0 = 3.5, z1 = 8.2, h = 7.4;
      const [S, , N] = rectFrames(x0, x1, z0, z1);
      for (const [fr, L] of [S, N]) {
        const dr = { u0: 1.3, u1: 4.1, y0: 0, y1: 2.9, D: 0.25 }, bw = { u0: 0.7, u1: L - 0.7, y0: 4.4, y1: 6.4, D: 0.2 };
        Bk.col = BR.mor; wallAt(fr, 0, L, 0, h, 0, [dr, bw]);
        Mt.col = M.alu; frameIn(Mt, fr, dr, 0.2, 0.08, { mull: [2.7], mw: 0.06 }); frameIn(Mt, fr, bw, 0.15, 0.07, { mull: [L / 2], mw: 0.07 });
        coping(fr, L, h, C.lime, 0.28, 0.08);
      }
      Cn.col = C.roof; roofQ(Cn, x0, x1, z0, z1, h + 0.05);
      colBox(x0, x1, z0, z1, h);
    }
    // roofs: membrane, the stair/lift penthouse, air handlers and exhaust stacks
    Cn.col = C.roof; roofQ(Cn, -7.5, 15.2, -5.5, 16.8, LV + 0.04); roofQ(Cn, 15.2, 62.2, -10.3, 16.8, LV + 0.04);
    {
      Mt.col = M.grey; bx(Mt, -2, 9.5, LV, LV + 3.4, -1.0, 10.5);
      for (const [fr, L] of rectFrames(-2, 9.5, -1.0, 10.5)) for (let u = 0.6; u < L - 0.3; u += 1.0) { Mt.col = '#8b8f92'; ufin(Mt, fr, u - 0.05, u + 0.05, LV + 0.15, LV + 3.2, -0.08, 0); }
      Cn.col = C.white; bx(Cn, -2.3, 9.8, LV + 3.4, LV + 3.7, -1.3, 10.8);
      Mt.col = M.unit; bx(Mt, 33, 50, LV, LV + 2.4, -3, 7); bx(Mt, 22, 29, LV, LV + 1.8, 4, 12);
      Mt.col = M.grey; beam(Mt, [41, LV + 1.4, 7], [41, LV + 1.4, 13], 1.2, 1.0);
      for (const [x, z] of [[54, -2], [54, 3], [27, -4]]) { Mt.col = M.unit; cyl(Mt, 0.6, 0.65, 1.2, x, LV, z, 10); Mt.col = M.louv; cyl(Mt, 0.75, 0.6, 0.25, x, LV + 1.2, z, 10); }
      Mt.col = M.alu; for (const [x, z] of [[57.5, -7.5], [58.6, -7.5], [59.7, -7.5]]) cyl(Mt, 0.25, 0.25, 4.6, x, LV, z, 8);
    }
    colBox(-7.5, 15.2, -5.5, 16.8, LV); colBox(15.2, 62.2, -10.3, 16.8, LV);
    // walkway furniture on the north side: bike racks along the curtain wall, concrete cube benches
    Mt.col = M.black;
    for (let i = 0; i < 9; i++) {
      const x = 31 + i * 1.1, z = -12.0;
      beam(Mt, [x, 0, z - 0.35], [x, 0.85, z - 0.35], 0.05, 0.05); beam(Mt, [x, 0, z + 0.35], [x, 0.85, z + 0.35], 0.05, 0.05);
      beam(Mt, [x, 0.85, z - 0.37], [x, 0.85, z + 0.37], 0.05, 0.05);
    }
    for (let i = 0; i < 7; i++) {
      const x = 0.5 + i * 1.1, z = -7.0;
      beam(Mt, [x, 0, z - 0.35], [x, 0.85, z - 0.35], 0.05, 0.05); beam(Mt, [x, 0, z + 0.35], [x, 0.85, z + 0.35], 0.05, 0.05);
      beam(Mt, [x, 0.85, z - 0.37], [x, 0.85, z + 0.37], 0.05, 0.05);
    }
  }

  // =================================================================== MEDICAL SCIENCES BUILDING
  // tall north block x -42.3..-13.0, z -6.8..35.8; low south block x -37.4..-13.0 (to z 45.7) and ..-21.9 (to z 57.8)
  {
    const NH = 19.6, SH = 13.6, TH = 15.2;
    // narrow punched window with a dark bronze frame
    function nwin(fr, holes, u, y0, w = 0.75, h = 1.8) {
      const H = { u0: u - w / 2, u1: u + w / 2, y0, y1: y0 + h, D: 0.22 };
      holes.push(H); Mt.col = M.bronze; frameIn(Mt, fr, H, 0.18, 0.06, { tr: [y0 + h * 0.62] });
      Cn.col = C.conc; hquad(Cn, fr, H.u0 - 0.03, H.u1 + 0.03, y0, -0.05, 0.02, 1); fquad(Cn, fr, H.u0 - 0.03, H.u1 + 0.03, y0 - 0.08, y0, -0.05);
    }
    // tall white-framed slot bay standing out of the wall, its glass turned like a sawtooth
    function slot(fr, u, y0, y1, w = 1.35, pj = 0.6) {
      const a = u - w / 2, b = u + w / 2, t = 0.14;
      Cn.col = C.white;
      fbx(Cn, fr, a, a + t, y0, y1, -pj, 0.02); fbx(Cn, fr, b - t, b, y0, y1, -0.22, 0.02);
      fbx(Cn, fr, a - 0.04, b + 0.04, y1, y1 + 0.2, -pj - 0.06, 0.02); fbx(Cn, fr, a - 0.04, b + 0.04, y0 - 0.22, y0, -pj - 0.06, 0.02);
      Gl.col = G.dark;
      const hint = [fr.n[0] + fr.d[0] * 0.4, 0, fr.n[2] + fr.d[2] * 0.4];
      quad(Gl, fr.P(a + t, y0, -pj + 0.06), fr.P(b - t, y0, -0.16), fr.P(b - t, y1, -0.16), fr.P(a + t, y1, -pj + 0.06), hint);
      Cn.col = C.white; for (const y of [y0 + (y1 - y0) / 3, y0 + 2 * (y1 - y0) / 3]) {
        const g = 0.05; quad(Cn, fr.P(a + t, y - g, -pj + 0.02), fr.P(b - t, y - g, -0.2), fr.P(b - t, y + g, -0.2), fr.P(a + t, y + g, -pj + 0.02), hint);
      }
    }
    // the recessed glazed loggia under the north block: brick piers, pale concrete panels, bronze-framed glass
    function loggia(fr, u0, u1, piers, dep = 1.8, yt = 3.6) {
      Gl.col = G.loggia; fquad(Gl, fr, u0, u1, 0, yt, dep);
      Mt.col = M.bronze; for (let u = u0; u <= u1 + 0.01; u += (u1 - u0) / Math.round((u1 - u0) / 1.5)) ufin(Mt, fr, u - 0.04, u + 0.04, 0, yt, dep - 0.1, dep);
      hfin(Mt, fr, u0, u1, 2.5, 2.58, dep - 0.1, dep); hfin(Mt, fr, u0, u1, 0, 0.35, dep - 0.1, dep);
      Cn.col = C.soffit; hquad(Cn, fr, u0, u1, yt, 0, dep, -1);
      Bk.col = BR.msbIn; squad(Bk, fr, u0, 0, yt, 0, dep, 1); squad(Bk, fr, u1, 0, yt, 0, dep, -1);
      Bk.col = BR.msb; for (const u of piers) fbx(Bk, fr, u - 0.45, u + 0.45, 0, yt, 0, dep);
      Cn.col = C.panel; fquad(Cn, fr, u0, u1, yt, yt + 1.0, -0.02); hquad(Cn, fr, u0, u1, yt, -0.02, 0, -1);
    }
    const rowU = (a, b, p) => { const n = Math.floor((b - a) / p), o = a + (b - a - n * p) / 2, r = []; for (let i = 0; i <= n; i++) r.push(o + i * p); return r; };

    // west front on Mathews (north block): loggia, the raised entrance at the south end, two window rows, slot crown
    {
      const fr = frame(-42.3, -6.8, -1, 0), L = 42.6, up = [];
      for (const u of rowU(2.2, 32.5, 3.0)) for (const y of [5.9, 9.7]) nwin(fr, up, u, y);
      Bk.col = BR.msb; wallAt(fr, 0, L, 4.6, NH, 0, up);
      loggia(fr, 1.0, 33.0, [6.5, 12.5, 18.5, 24.5, 30.5]);
      Bk.col = BR.msb; fbx(Bk, fr, 0, 1.0, 0, 3.6, 0, 1.8);
      // entrance bay: brick sides, deep recess with doors, concrete canopy band
      const ent = { u0: 35.2, u1: 41.0, y0: 0.9, y1: 3.6, D: 2.4, g: G.loggia };
      Bk.col = BR.msb; wallAt(fr, 33.0, L, 0, 4.6, 0, [ent]);
      Mt.col = M.alu; frameIn(Mt, fr, ent, 2.35, 0.1, { mull: [36.6, 38.1, 39.6], mw: 0.08, tr: [3.0] });
      Cn.col = C.panel; fbx(Cn, fr, 33.0, L + 0.1, 3.6, 4.6, -0.35, 0.02);
      Cn.col = C.soffit; hquad(Cn, fr, ent.u0, ent.u1, 3.58, 0, 2.4, -1);
      for (const u of [4, 10.5, 17, 23.5, 30, 36.5]) slot(fr, u, 12.6, 19.0);
      coping(fr, L, NH, C.conc, 0.5, 0.14);
      // steps and landing to the entrance, rails, planter walls, hedges along the loggia
      const xl = -42.3, z0 = -6.8 + 34.0, z1 = -6.8 + 42.4;
      Cn.col = C.conc; bx(Cn, xl - 3.2, xl, 0, 0.9, z0, z1);
      for (let i = 1; i <= 5; i++) bx(Cn, xl - 3.2 - i * 0.34, xl - 3.2, 0, 0.9 - i * 0.15, z0 + 1.5, z1 - 1.5);
      rail([xl - 3.2, z0 + 1.45], [xl - 4.9, z0 + 1.45], 0.9, 0.95, 0.15); rail([xl - 3.2, z1 - 1.45], [xl - 4.9, z1 - 1.45], 0.9, 0.95, 0.15);
      rail([xl - 3.2, (z0 + z1) / 2], [xl - 4.9, (z0 + z1) / 2], 0.9, 0.95, 0.15);
      Cn.col = C.conc; bx(Cn, xl - 6.5, xl - 3.4, 0, 0.6, z0 - 6.5, z0 - 0.2);
      Cn.col = C.soil; bx(Cn, xl - 6.3, xl - 3.6, 0.6, 0.64, z0 - 6.3, z0 - 0.4);
      shrub(xl - 5, z0 - 4.6, 0.9, 1.4); shrub(xl - 5, z0 - 2.0, 1.0, 1.4);
      colBox(xl - 4.9, xl, z0, z1, 0.9); colBox(xl - 6.5, xl - 3.4, z0 - 6.5, z0 - 0.2, 0.6);
      for (let z = -4.5; z < 26; z += 2.6) shrub(xl - 1.3, z, 0.85, 1.6, [0.9, 1.0, 0.9]);
    }
    // north front on the walkway: a door bay, the loggia, windows and slots
    {
      const fr = frame(-13.0, -6.8, 0, -1), L = 29.3, up = [], dr = { u0: 2.0, u1: 4.6, y0: 0, y1: 2.9, D: 0.3 };
      for (const u of rowU(1.5, 27.8, 3.0)) for (const y of [5.9, 9.7]) nwin(fr, up, u, y);
      Bk.col = BR.msb; wallAt(fr, 0, L, 4.6, NH, 0, up);
      Bk.col = BR.msb; wallAt(fr, 0, 6.0, 0, 3.62, 0, [dr]);
      Mt.col = M.alu; frameIn(Mt, fr, dr, 0.25, 0.08, { mull: [3.3], mw: 0.06, tr: [2.3] });
      loggia(fr, 6.0, 28.3, [12, 18, 24]);
      Bk.col = BR.msb; fbx(Bk, fr, 28.3, L, 0, 3.6, 0, 1.8);
      for (const u of [6, 12.5, 19, 25.5]) slot(fr, u, 12.6, 19.0);
      coping(fr, L, NH, C.conc, 0.5, 0.14);
    }
    // east side on the service court: punched windows, loading dock under a dark canopy (south block part first)
    {
      const fr = frame(-13.0, 45.8, 1, 0), L = 52.6, lo = [], up = [], dk = [];
      for (const u of rowU(1.5, 9.0, 3.2)) for (const y of [5.6, 9.2]) nwin(fr, lo, u, y, 0.9);
      for (const u of rowU(11.0, 51.5, 3.4)) for (const y of [1.0, 5.6, 9.2, 12.8, 16.4]) {
        if (y < 3 && u < 27) continue;                         // dock doors there
        if (y < 9 && u > 36.5 && u < 43.5) continue;            // the Morrill connector
        nwin(fr, up, u, y, 0.9);
      }
      for (const [a, b] of [[14.5, 17.8], [19.0, 22.3], [23.5, 26.0]]) dk.push({ u0: a, u1: b, y0: 0, y1: 3.0, D: 0.15, g: null });
      Bk.col = BR.msb; wallAt(fr, 0, 10, 0, SH, 0, lo); wallAt(fr, 10, L, 0, NH, 0, up.concat(dk));
      Mt.col = M.grey; for (const h of dk) { fquad(Mt, fr, h.u0, h.u1, 0, 3.0, 0.15); for (let y = 0.5; y < 3; y += 0.5) hfin(Mt, fr, h.u0, h.u1, y - 0.02, y + 0.02, 0.12, 0.15); }
      Mt.col = M.dock; fbx(Mt, fr, 13.5, 27.0, 3.4, 3.9, -2.8, 0.02);
      Cn.col = C.conc; fbx(Cn, fr, 13.5, 27.0, 0, 1.15, -2.6, 0.02);
      coping(fr, 10, SH, C.conc, 0.4, 0.12); { Cn.col = C.conc; fbx(Cn, fr, 9.9, L + 0.14, NH - 0.02, NH + 0.5, -0.14, 0.32); }
      colBox(-13.0, -10.4, 45.8 - 27.0, 45.8 - 13.5, 1.15);
    }
    // north block: south face above the low block, and its exposed end west of it
    {
      const fr = frame(-42.3, 35.8, 0, 1), L = 29.3;
      Bk.col = BR.msb; wallAt(fr, 0, 4.9, 0, NH, 0, []); wallAt(fr, 4.9, L, SH - 0.05, NH, 0, []);
      for (const u of [10.5, 20.5]) slot(fr, u, 14.0, 19.0);
      coping(fr, L, NH, C.conc, 0.5, 0.14);
    }
    // south block: Mathews front with two brick towers, string band, slit windows, a louvre
    {
      const fr = frame(-37.4, 35.8, -1, 0), L = 22, holes = [];
      for (const u of [8.6, 9.6, 10.6, 11.6, 20.0, 20.9]) { const h = { u0: u - 0.22, u1: u + 0.22, y0: 0.7, y1: 2.8, D: 0.25 }; holes.push(h); Mt.col = M.bronze; frameIn(Mt, fr, h, 0.21, 0.05); }
      const lv = { u0: 8.7, u1: 12.1, y0: 10.0, y1: 12.4, D: 0.35, g: null }; holes.push(lv);
      Bk.col = BR.msb; wallAt(fr, 0, L, 0, SH, 0, holes);
      Mt.col = M.louv; fquad(Mt, fr, lv.u0, lv.u1, lv.y0, lv.y1, 0.35); Mt.col = M.blade; for (let y = lv.y0 + 0.2; y < lv.y1; y += 0.3) hfin(Mt, fr, lv.u0, lv.u1, y - 0.03, y + 0.03, 0.15, 0.35);
      Cn.col = C.conc; fbx(Cn, fr, 0, L + 0.1, 3.1, 3.8, -0.12, 0.02);
      coping(fr, L, SH, C.conc, 0.4, 0.12);
      // the towers (x -39.0..-37.4): brick shafts with a louvre slot near the top and a concrete cap
      for (const [z0, z1] of [[38.1, 42.8], [49.6, 54.3]]) {
        Bk.col = BR.msb; bx(Bk, -39.0, -37.4, 0, TH, z0, z1);
        Cn.col = C.conc; bx(Cn, -39.15, -37.3, TH, TH + 0.45, z0 - 0.15, z1 + 0.15); bx(Cn, -39.12, -37.4, 3.1, 3.8, z0 - 0.12, z1 + 0.12);
        Mt.col = M.louv; quad(Mt, [-39.03, 11.6, z0 + 1.2], [-39.03, 11.6, z1 - 1.2], [-39.03, 14.2, z1 - 1.2], [-39.03, 14.2, z0 + 1.2], [-1, 0, 0]);
        Mt.col = M.blade; for (let y = 11.8; y < 14.1; y += 0.32) bx(Mt, -39.1, -39.0, y, y + 0.06, z0 + 1.2, z1 - 1.2);
      }
    }
    // south block: south front with the corner oriel, the stepped south-east faces
    {
      const fr = frame(-37.4, 57.8, 0, 1), L = 15.5, holes = [];
      for (const u of [2.5, 3.4, 4.3, 5.2]) { const h = { u0: u - 0.22, u1: u + 0.22, y0: 0.7, y1: 2.8, D: 0.25 }; holes.push(h); Mt.col = M.bronze; frameIn(Mt, fr, h, 0.21, 0.05); }
      Bk.col = BR.msb; wallAt(fr, 0, L, 0, SH, 0, holes);
      Cn.col = C.conc; fbx(Cn, fr, -0.1, L + 0.1, 3.1, 3.8, -0.12, 0.02);
      coping(fr, L, SH, C.conc, 0.4, 0.12);
      // oriel: concrete-framed glazed box standing out near the east end
      const a = 10.6, b = 14.4, y0 = 9.4, y1 = 12.6, pj = 1.1;
      Cn.col = C.conc; fbx(Cn, fr, a, b, y0 - 0.35, y0, -pj, 0); fbx(Cn, fr, a, b, y1, y1 + 0.35, -pj, 0);
      fbx(Cn, fr, a, a + 0.25, y0, y1, -pj, 0); fbx(Cn, fr, b - 0.25, b, y0, y1, -pj, 0);
      Gl.col = G.dark; fquad(Gl, fr, a + 0.25, b - 0.25, y0, y1, -pj + 0.2);
      Mt.col = M.bronze; ufin(Mt, fr, (a + b) / 2 - 0.04, (a + b) / 2 + 0.04, y0, y1, -pj + 0.12, -pj + 0.2);
    }
    { const fr = frame(-21.9, 57.8, 1, 0), L = 12.1; Bk.col = BR.msb; wallAt(fr, 0, L, 0, SH, 0, []); Cn.col = C.conc; fbx(Cn, fr, -0.1, L + 0.1, 3.1, 3.8, -0.12, 0.02); coping(fr, L, SH, C.conc, 0.4, 0.12); }
    { const fr = frame(-21.9, 45.7, 0, 1), L = 8.9; Bk.col = BR.msb; wallAt(fr, 0, L, 0, SH, 0, []); Cn.col = C.conc; fbx(Cn, fr, -0.1, L + 0.1, 3.1, 3.8, -0.12, 0.02); coping(fr, L, SH, C.conc, 0.4, 0.12); }
    // roofs: membrane, brick penthouse and chimney, rail and exhaust stacks over the court, a unit on the low block
    Cn.col = C.roof; roofQ(Cn, -42.3, -13.0, -6.8, 35.8, NH + 0.05); roofQ(Cn, -37.4, -13.0, 35.8, 45.7, SH + 0.05); roofQ(Cn, -37.4, -21.9, 45.7, 57.8, SH + 0.05);
    Bk.col = BR.msb; bx(Bk, -33, -22, NH, NH + 3.8, 6, 20); Cn.col = C.conc; bx(Cn, -33.15, -21.85, NH + 3.8, NH + 4.15, 5.85, 20.15);
    Mt.col = M.louv; quad(Mt, [-33.02, NH + 0.8, 9], [-33.02, NH + 0.8, 17], [-33.02, NH + 3.0, 17], [-33.02, NH + 3.0, 9], [-1, 0, 0]);
    Bk.col = BR.msb; bx(Bk, -20.5, -18.7, NH, NH + 5.6, 23, 24.8); Cn.col = C.conc; bx(Cn, -20.65, -18.55, NH + 5.6, NH + 5.85, 22.85, 24.95);
    rail([-14.0, -5.8], [-14.0, 34.8], NH + 0.4, 1.0);
    Mt.col = M.alu; for (const [x, z] of [[-16, 2], [-16, 4], [-17.5, 3], [-16, 28], [-17.5, 28]]) cyl(Mt, 0.2, 0.2, 2.6, x, NH, z, 8);
    Mt.col = M.unit; bx(Mt, -30, -24, SH, SH + 1.6, 40, 44); bx(Mt, -20, -16, NH, NH + 1.4, 10, 14);
    // collision: the outline
    const msb = kit.footprint('w137759336'); if (msb) kit.collidePoly(msb.outer, NH);
  }

  // =================================================================== the walkway between Burrill and Morrill
  {
    // raised concrete planters with shrubs, trees, acorn lamps
    Cn.col = C.conc; bx(Cn, 40, 53, 0, 0.5, -26.5, -21.5); bx(Cn, 28, 36, 0, 0.5, -27.5, -23.5);
    Cn.col = C.soil; bx(Cn, 40.25, 52.75, 0.5, 0.54, -26.25, -21.75); bx(Cn, 28.25, 35.75, 0.5, 0.54, -27.25, -23.75);
    colBox(40, 53, -26.5, -21.5, 0.5); colBox(28, 36, -27.5, -23.5, 0.5);
    for (const x of [42, 45, 48, 51]) shrub(x, -24, 0.9, 1.4, [0.95, 1.05, 0.9]);
    for (const x of [30, 33.5]) shrub(x, -25.5, 0.8, 1.3);
    tree(46.5, -15.5, 10, 'maple'); tree(5, -22, 11, 'maple'); tree(-24, -18, 12, 'oak'); tree(-4, -14, 7, 'orn'); tree(66, -7, 9, 'conifer');
    for (const [x, z] of [[1, -13.5], [33, -16], [-30, -19]]) {
      Mt.col = M.black; cyl(Mt, 0.09, 0.13, 3.6, x, 0, z, 8); cyl(Mt, 0.17, 0.17, 0.25, x, 3.6, z, 8);
      Cn.col = C.white; add(Cn, new THREE.SphereGeometry(0.28, 10, 7).scale(1, 1.25, 1).translate(x, 4.1, z)); kit.lamp(x, 4.1, z, 0.56, 50);
      Mt.col = M.black; cyl(Mt, 0.04, 0.12, 0.22, x, 4.42, z, 8);
      colBox(x - 0.15, x + 0.15, z - 0.15, z + 0.15, 3.6);
    }
    // concrete cube benches (Commons photo of the courtyard)
    Cn.col = C.conc; for (const [x, z] of [[-11, -13], [-9.2, -13.4], [-7.4, -13]]) { bx(Cn, x - 0.6, x + 0.6, 0, 0.45, z - 0.35, z + 0.35); colBox(x - 0.6, x + 0.6, z - 0.35, z + 0.35, 0.45); }
    for (const x of [-6, -2, 2, 6, 10, 14]) shrub(x, -8.0, 0.8, 1.3);
    for (const x of [27, 50, 55]) shrub(x, -12.2, 0.9, 1.4);
  }

  // ---------------------------------------------------------------- materials and meshes
  const brick = kit.material({ color: '#ffffff', kind: 0, vertexColors: true });
  const conc = kit.material({ color: '#ffffff', kind: 2, rough: 0.85, vertexColors: true });
  const glass = kit.material({ color: '#ffffff', kind: 4, vertexColors: true });
  const metal = kit.material({ color: '#ffffff', kind: 5, rough: 0.5, metal: 0.45, vertexColors: true });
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
  group.add(kit.merge(fin(Bk), brick), kit.merge(fin(Cn), conc), kit.merge(fin(Gl), glass, { shadow: false }), kit.merge(fin(Mt), metal));
  group.rotation.y = PHI; group.position.set(OX, 0, OZ);
  // Burrill collision uses its outline too (the boxes above cover the bar and wings)
  const bur = kit.footprint('w137759344'); if (bur) kit.collidePoly(bur.outer, 21);
  return { object: group };
}
