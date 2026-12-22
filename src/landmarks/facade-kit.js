// Shared facade toolkit for the photo-modelled buildings in gregory-sixth.js, ag-gregory.js, pennsylvania-ave.js,
// armory-wright.js and lincoln-ave.js. Not a landmark itself (not in index.js MODULES).
//
// Everything a module draws goes into four vertex-coloured buckets that become one mesh each (four draw calls for the
// whole module, however many buildings it holds): brick, stone (limestone, precast, concrete, white trim, metal
// frames, railings, lettering), glass, and roof (slate, zinc, membrane, standing seam).
// Buildings are drawn in a local frame per site: x along the building, z across, origin and turn set by site().
//
// Wall frames: frame(px, pz, nx, nz) is a wall plane whose left end seen from outside is (px, pz) and whose outward
// normal is (nx, nz); u runs along the wall to the right, y up, and a depth 'dep' is measured inward from the face
// (negative = proud of it).
import { corners } from '../nums.js';
import { FACE } from '../layers.js';
import { drawDoor, noteDoorway } from './door-kit.js';

// block capitals as strokes [x0, y0, x1, y1] in a unit cell (siebel-design.js uses them too)
export const FONT = {
  A: [[0, 0, 0.5, 1], [0.5, 1, 1, 0], [0.22, 0.4, 0.78, 0.4]], B: [[0, 0, 0, 1], [0, 1, 0.75, 1], [0.75, 1, 0.9, 0.85], [0.9, 0.85, 0.9, 0.62], [0.9, 0.62, 0.75, 0.5], [0, 0.5, 0.75, 0.5], [0.75, 0.5, 1, 0.35], [1, 0.35, 1, 0.15], [1, 0.15, 0.82, 0], [0, 0, 0.82, 0]],
  C: [[1, 1, 0.2, 1], [0.2, 1, 0, 0.8], [0, 0.8, 0, 0.2], [0, 0.2, 0.2, 0], [0.2, 0, 1, 0]], D: [[0, 0, 0, 1], [0, 1, 0.7, 1], [0.7, 1, 1, 0.7], [1, 0.7, 1, 0.3], [1, 0.3, 0.7, 0], [0.7, 0, 0, 0]],
  E: [[0, 0, 0, 1], [0, 1, 1, 1], [0, 0.5, 0.75, 0.5], [0, 0, 1, 0]], F: [[0, 0, 0, 1], [0, 1, 1, 1], [0, 0.5, 0.75, 0.5]],
  G: [[1, 0.85, 0.85, 1], [0.85, 1, 0.15, 1], [0.15, 1, 0, 0.8], [0, 0.8, 0, 0.2], [0, 0.2, 0.2, 0], [0.2, 0, 1, 0], [1, 0, 1, 0.45], [1, 0.45, 0.55, 0.45]],
  H: [[0, 0, 0, 1], [1, 0, 1, 1], [0, 0.5, 1, 0.5]], I: [[0.5, 0, 0.5, 1], [0.2, 1, 0.8, 1], [0.2, 0, 0.8, 0]], J: [[1, 1, 1, 0.2], [1, 0.2, 0.8, 0], [0.8, 0, 0.2, 0], [0.2, 0, 0, 0.25]],
  K: [[0, 0, 0, 1], [0, 0.42, 1, 1], [0.32, 0.6, 1, 0]], L: [[0, 1, 0, 0], [0, 0, 1, 0]], M: [[0, 0, 0, 1], [0, 1, 0.5, 0.4], [0.5, 0.4, 1, 1], [1, 1, 1, 0]],
  N: [[0, 0, 0, 1], [0, 1, 1, 0], [1, 0, 1, 1]], O: [[0.2, 0, 0.8, 0], [0.8, 0, 1, 0.2], [1, 0.2, 1, 0.8], [1, 0.8, 0.8, 1], [0.8, 1, 0.2, 1], [0.2, 1, 0, 0.8], [0, 0.8, 0, 0.2], [0, 0.2, 0.2, 0]],
  P: [[0, 0, 0, 1], [0, 1, 0.85, 1], [0.85, 1, 1, 0.85], [1, 0.85, 1, 0.6], [1, 0.6, 0.85, 0.45], [0.85, 0.45, 0, 0.45]],
  Q: [[0.2, 0, 0.8, 0], [0.8, 0, 1, 0.2], [1, 0.2, 1, 0.8], [1, 0.8, 0.8, 1], [0.8, 1, 0.2, 1], [0.2, 1, 0, 0.8], [0, 0.8, 0, 0.2], [0, 0.2, 0.2, 0], [0.6, 0.3, 1.05, -0.08]],
  R: [[0, 0, 0, 1], [0, 1, 0.85, 1], [0.85, 1, 1, 0.85], [1, 0.85, 1, 0.65], [1, 0.65, 0.85, 0.5], [0.85, 0.5, 0, 0.5], [0.4, 0.5, 1, 0]],
  S: [[1, 0.85, 0.85, 1], [0.85, 1, 0.15, 1], [0.15, 1, 0, 0.85], [0, 0.85, 0, 0.65], [0, 0.65, 0.15, 0.5], [0.15, 0.5, 0.85, 0.5], [0.85, 0.5, 1, 0.35], [1, 0.35, 1, 0.15], [1, 0.15, 0.85, 0], [0.85, 0, 0.15, 0], [0.15, 0, 0, 0.15]],
  T: [[0, 1, 1, 1], [0.5, 1, 0.5, 0]], U: [[0, 1, 0, 0.2], [0, 0.2, 0.2, 0], [0.2, 0, 0.8, 0], [0.8, 0, 1, 0.2], [1, 0.2, 1, 1]], V: [[0, 1, 0.5, 0], [0.5, 0, 1, 1]],
  W: [[0, 1, 0.22, 0], [0.22, 0, 0.5, 0.6], [0.5, 0.6, 0.78, 0], [0.78, 0, 1, 1]], X: [[0, 0, 1, 1], [0, 1, 1, 0]], Y: [[0, 1, 0.5, 0.5], [1, 1, 0.5, 0.5], [0.5, 0.5, 0.5, 0]], Z: [[0, 1, 1, 1], [1, 1, 0, 0], [0, 0, 1, 0]],
  "'": [[0.5, 1, 0.45, 0.75]], '.': [[0.45, 0, 0.55, 0]], '&': [[1, 0, 0.2, 0.75], [0.2, 0.75, 0.35, 1], [0.35, 1, 0.6, 0.8], [0.6, 0.8, 0, 0.25], [0, 0.25, 0.2, 0], [0.2, 0, 0.6, 0], [0.6, 0, 1, 0.4]],
  '1': [[0.3, 0.8, 0.55, 1], [0.55, 1, 0.55, 0], [0.25, 0, 0.85, 0]], '0': [[0, 0, 1, 0], [1, 0, 1, 1], [1, 1, 0, 1], [0, 1, 0, 0]],
};

export function makeFacadeKit(kit) {
  const { THREE } = kit;
  const V3 = THREE.Vector3;
  const bucket = (vc) => ({ t: new Map(), g: [], vc });
  const BK = { brick: bucket(true), stone: bucket(true), glass: bucket(false), roof: bucket(true) };
  // a paint: bucket + colour
  const P = (m, c) => ({ m, c });
  let S = { ox: 0, oz: 0, phi: 0, c: 1, s: 0, M: new THREE.Matrix4() };
  const F = { THREE, P, BK };

  // ---------------------------------------------------------------- site transform
  F.site = (ox, oz, phi = 0) => {
    const M = new THREE.Matrix4().makeRotationY(phi).setPosition(ox, 0, oz);
    S = { ox, oz, phi, c: Math.cos(phi), s: Math.sin(phi), M };
    return F;
  };
  F.W = (x, z) => [S.ox + x * S.c + z * S.s, S.oz - x * S.s + z * S.c];
  // the light over a door drawn on wall frame fr at u (kit.entrance)
  F.entrance = (fr, u) => { const p = fr.P(u, 0, 0), n = fr.n; kit.entrance(...F.W(p[0], p[2]), n[0] * S.c + n[2] * S.s, n[2] * S.c - n[0] * S.s); };
  F.L = (x, z) => { const dx = x - S.ox, dz = z - S.oz; return [dx * S.c - dz * S.s, dx * S.s + dz * S.c]; };
  F.ringL = (r) => r.map(([x, z]) => F.L(x, z));
  // OSM outline in the local frame (walls want it clockwise in screen terms; see ringWalls)
  F.fp = (id) => { const f = kit.footprint(id); return f ? F.ringL(f.outer) : null; };
  // dominant direction of an OSM outline (angle of its longest edge, folded into -45..45 deg) for site()
  F.phiOf = (id) => {
    const r = kit.footprint(id).outer; let best = 0, a = 0;
    for (let i = 0; i < r.length; i++) { const p = r[i], q = r[(i + 1) % r.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]); if (L > best) { best = L; a = Math.atan2(q[1] - p[1], q[0] - p[0]); } }
    while (a > Math.PI / 4) a -= Math.PI / 2; while (a < -Math.PI / 4) a += Math.PI / 2;
    return -a;
  };

  // ---------------------------------------------------------------- raw triangles and geometries
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const crs = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const xf = (p) => [S.ox + p[0] * S.c + p[2] * S.s, p[1], S.oz - p[0] * S.s + p[2] * S.c];
  function tri(p, a, b, c, hint) {
    const B = BK[p.m]; let T = B.t.get(B.vc ? p.c : '-'); if (!T) B.t.set(B.vc ? p.c : '-', T = corners());
    const A = xf(a), Bv = xf(b), C = xf(c);
    if (hint) { const h = [hint[0] * S.c + hint[2] * S.s, hint[1], -hint[0] * S.s + hint[2] * S.c]; if (dot(crs(sub(Bv, A), sub(C, A)), h) < 0) { T.tri(A, C, Bv); return; } }
    T.tri(A, Bv, C);
  }
  const quad = (p, a, b, c, d, hint) => { tri(p, a, b, c, hint); tri(p, a, c, d, hint); };
  const geo = (p, g) => { g.applyMatrix4(S.M); if (BK[p.m].vc) kit.tint(g, p.c); BK[p.m].g.push(g); return g; };
  F.tri = tri; F.quad = quad; F.geo = geo;
  F.box = (p, x0, x1, y0, y1, z0, z1) => geo(p, kit.box(x1 - x0, y1 - y0, z1 - z0, (x0 + x1) / 2, y0, (z0 + z1) / 2));
  F.boxr = (p, cx, cz, w, d, y0, y1, ry = 0) => geo(p, kit.box(w, y1 - y0, d, cx, y0, cz, ry));
  F.cyl = (p, r0, r1, h, x, y, z, seg = 12) => geo(p, kit.cyl(r0, r1, h, x, y, z, seg));
  F.ext = (p, ring, y0, y1, holes = []) => geo(p, kit.extrude(ring, y0, y1, holes));
  F.lathe = (p, pts, x, y, z, seg = 12) => geo(p, new THREE.LatheGeometry(pts.map(([r, h]) => new THREE.Vector2(r, h)), seg).translate(x, y, z));
  F.sphere = (p, r, x, y, z, ws = 10, hs = 7) => geo(p, new THREE.SphereGeometry(r, ws, hs).translate(x, y, z));
  F.beam = (p, a, b, w, h, up = [0, 1, 0]) => {
    const A = new V3(...a), Bp = new V3(...b), L = A.distanceTo(Bp);
    const g = new THREE.BoxGeometry(w, h, L); g.applyMatrix4(new THREE.Matrix4().lookAt(A, Bp, new V3(...up)));
    g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); return geo(p, g);
  };
  F.offset = (r, d) => kit.offset(r, d);
  F.rr = (x0, x1, z0, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
  F.hpave = (p, x0, x1, z0, z1, y) => quad(p, [x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1], [0, 1, 0]);
  // flat horizontal polygon (local ring) at height y facing up (or down with dir = -1)
  F.flatPoly = (p, ring, y, dir = 1, holes = []) => {
    const sh = new THREE.Shape(ring.map(([x, z]) => new THREE.Vector2(x, -z)));
    for (const h of holes) sh.holes.push(new THREE.Path(h.map(([x, z]) => new THREE.Vector2(x, -z))));
    const g = new THREE.ShapeGeometry(sh); g.rotateX(-Math.PI / 2);
    if (dir < 0) { const idx = g.index.array; for (let i = 0; i < idx.length; i += 3) { const t = idx[i]; idx[i] = idx[i + 1]; idx[i + 1] = t; } const n = g.attributes.normal; for (let i = 0; i < n.count; i++) n.setXYZ(i, 0, -1, 0); }
    g.translate(0, y, 0); return geo(p, g);
  };

  // ---------------------------------------------------------------- wall frames
  F.frame = (px, pz, nx, nz) => {
    const dx = nz, dz = -nx;
    const m = new THREE.Matrix4().makeBasis(new V3(dx, 0, dz), new V3(0, 1, 0), new V3(nx, 0, nz)).setPosition(px, 0, pz);
    return { m, n: [nx, 0, nz], d: [dx, 0, dz], px, pz, P: (u, y, dep = 0) => [px + dx * u - nx * dep, y, pz + dz * u - nz * dep] };
  };
  // frame along a ring edge a -> b (ring wound so the outside is on the left of a->b in x-east/z-south)
  F.edge = (a, b) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), dx = (b[0] - a[0]) / L, dz = (b[1] - a[1]) / L; const fr = F.frame(a[0], a[1], -dz, dx); fr.L = L; return fr; };
  F.area = (r) => { let A = 0; for (let i = 0; i < r.length; i++) { const a = r[i], b = r[(i + 1) % r.length]; A += a[0] * b[1] - b[0] * a[1]; } return A / 2; };
  F.wind = (r) => (F.area(r) > 0 ? r.slice().reverse() : r.slice());
  // where a wall set back s behind edge i of a ring (as F.wind returns it) starts and ends: how far short of the edge's
  // two ends (s at a square outer corner, where it meets the next side's; -s at an inner one, where it runs on; 0 in line)
  F.setback = (r, i, s) => {
    const n = r.length, at = (k) => { const a = r[(k + n - 1) % n], b = r[k % n], c = r[(k + 1) % n], x = b[0] - a[0], z = b[1] - a[1], X = c[0] - b[0], Z = c[1] - b[1], t = (x * Z - z * X) / (Math.hypot(x, z) * Math.hypot(X, Z)); const c1 = (x * X + z * Z) / (Math.hypot(x, z) * Math.hypot(X, Z));
      return -s * t / Math.max(0.35, 1 + c1); };                        // (tan of half the turn: s at a right angle, a little at a curve's shallow bends)
    return [at(i), at(i + 1)];
  };
  // call fn(fr, i, a, b) for every edge of a ring, with frames facing out
  // (ringWallsSteps: the same as a generator, pausing after each wall, for a build that yields; ringWalls runs it straight through)
  F.ringWalls = (ring, fn) => { const it = F.ringWallsSteps(ring, fn); let r = it.next(); while (!r.done) r = it.next(); return r.value; };
  F.ringWallsSteps = function* (ring, fn) { const r = F.wind(ring); for (let i = 0; i < r.length; i++) { const a = r[i], b = r[(i + 1) % r.length]; if (Math.hypot(b[0] - a[0], b[1] - a[1]) < 0.05) continue; fn(F.edge(a, b), i, a, b); yield; } return r; };
  // box in wall space: u0..u1, y0..y1, depth d0..d1 (inward positive; d0 < d1)
  F.fbox = (p, fr, u0, u1, y0, y1, d0, d1) => {
    const g = new THREE.BoxGeometry(u1 - u0, y1 - y0, d1 - d0); g.translate((u0 + u1) / 2, (y0 + y1) / 2, -(d0 + d1) / 2); g.applyMatrix4(fr.m); return geo(p, g);
  };
  F.fq = (p, fr, u0, u1, y0, y1, dep = 0) => quad(p, fr.P(u0, y0, dep), fr.P(u1, y0, dep), fr.P(u1, y1, dep), fr.P(u0, y1, dep), fr.n);
  // the same face seen from behind (the roof side of a parapet, the inside of a screen)
  F.bq = (p, fr, u0, u1, y0, y1, dep = 0) => quad(p, fr.P(u0, y0, dep), fr.P(u1, y0, dep), fr.P(u1, y1, dep), fr.P(u0, y1, dep), [-fr.n[0], 0, -fr.n[2]]);
  // side quad at u between depths, facing -u (s = -1) or +u (s = 1)
  F.sq = (p, fr, u, y0, y1, d0, d1, s) => quad(p, fr.P(u, y0, d0), fr.P(u, y0, d1), fr.P(u, y1, d1), fr.P(u, y1, d0), [fr.d[0] * s, 0, fr.d[2] * s]);
  F.hq = (p, fr, u0, u1, y, d0, d1, dir) => quad(p, fr.P(u0, y, d0), fr.P(u1, y, d0), fr.P(u1, y, d1), fr.P(u0, y, d1), [0, dir, 0]);
  // thin parts that can be seen from both sides, each as a face and its back t metres behind it (never one two-sided face:
  // the two sides are lit differently): a sheet (any quad: a canopy, an overhanging roof slope), a panel in the plane of
  // the wall (a railing, a sign), a cheek across it at u (the end of a balcony), and a flight of stairs or a ramp from
  // (ua, ya) up to (ub, yb) over the depths d0..d1, t thick
  F.sheet = (p, a, b, c, d, hint, t = 0.03) => {
    const n = crs(sub(b, a), sub(c, a)), k = t / (Math.hypot(...n) || 1) * (dot(n, hint) < 0 ? 1 : -1), off = (q) => [q[0] + n[0] * k, q[1] + n[1] * k, q[2] + n[2] * k];
    quad(p, a, b, c, d, hint); quad(p, off(a), off(b), off(c), off(d), [-hint[0], -hint[1], -hint[2]]);
  };
  F.panel = (p, fr, u0, u1, y0, y1, dep = 0, t = 0.03) => { F.fq(p, fr, u0, u1, y0, y1, dep); F.bq(p, fr, u0, u1, y0, y1, dep + t); };
  F.cheek = (p, fr, u, y0, y1, d0, d1, s, t = 0.03) => { F.sq(p, fr, u, y0, y1, d0, d1, s); F.sq(p, fr, u - s * t, y0, y1, d0, d1, -s); };
  F.flight = (p, fr, ua, ya, ub, yb, d0, d1, t = 0.16) => {
    for (const [e, s] of [[0, 1], [t, -1]]) quad(p, fr.P(ua, ya - e, d0), fr.P(ub, yb - e, d0), fr.P(ub, yb - e, d1), fr.P(ua, ya - e, d1), [0, s, 0]);
    for (const [d, s] of [[d0, 1], [d1, -1]]) quad(p, fr.P(ua, ya, d), fr.P(ub, yb, d), fr.P(ub, yb - t, d), fr.P(ua, ya - t, d), [fr.n[0] * s, 0, fr.n[2] * s]);
  };
  // a cloth awning over u0..u1: from height y on the wall it falls by drop to out metres in front of it, with a valance
  // val deep along the front and closed ends. People stand under it: every face has its back 2 cm behind it.
  // (p2: a second colour for every other stripe, sw wide)
  F.awning = (p, fr, u0, u1, y, drop, out, val = 0.3, p2 = null, sw = 0.55) => {
    const n = fr.n, d = fr.d, yf = y - drop;
    for (const [s, e] of [[1, 0], [-1, 0.02]]) {
      const a = u0 + e, b = u1 - e, o = -out + e;
      const k = p2 && !e ? Math.max(1, Math.round((b - a) / sw)) : 1;
      for (let i = 0; i < k; i++) {
        const q = i % 2 ? p2 : p, ua = a + (b - a) * i / k, ub = a + (b - a) * (i + 1) / k;
        quad(q, fr.P(ua, y - e, 0), fr.P(ub, y - e, 0), fr.P(ub, yf - e, o), fr.P(ua, yf - e, o), [n[0] * s, s, n[2] * s]);
        quad(q, fr.P(ua, yf - val, o), fr.P(ub, yf - val, o), fr.P(ub, yf - e, o), fr.P(ua, yf - e, o), [n[0] * s, 0, n[2] * s]);
      }
      for (const [u, t] of [[a, -s], [b, s]]) tri(p, fr.P(u, y - e, 0), fr.P(u, yf - e, o), fr.P(u, yf - val, o), [d[0] * t, 0, d[2] * t]);
    }
  };
  // flat polygon in wall space [[u, y]] at depth dep
  F.fpoly = (p, fr, pts, dep = 0) => { const g = new THREE.ShapeGeometry(new THREE.Shape(pts.map(([u, y]) => new THREE.Vector2(u, y)))); g.translate(0, 0, -dep); g.applyMatrix4(fr.m); return geo(p, g); };

  // a doorway: the shared door set (door-kit.js: frame, leaves, handles) in an opening w x h round u, its glass at depth
  // dep. o: door-kit's own options, and the paints: frame, leaf (the frame's when left out), pull, glass
  // (noteDoor alone: for a door drawn some other way)
  F.noteDoor = (fr, u, y0) => { const p = fr.P(u, 0), [x, z] = F.W(p[0], p[2]), [x1, z1] = F.W(p[0] + fr.n[0], p[2] + fr.n[2]); noteDoorway(x, z, x1 - x, z1 - z, y0); };
  F.door = (fr, u, dep, o = {}) => {
    F.noteDoor(fr, u, o.y0);
    const fp = o.frameP || P('stone', '#2c3033'), Q = { frame: fp, leaf: o.leafP || fp, pull: o.pullP || P('stone', '#c6cacc') };
    drawDoor(o, u, dep, (role, ...r) => { if (r[4] === r[5]) F.fq(Q[role] || o.glassP || GL, fr, ...r.slice(0, 5)); else F.fbox(Q[role], fr, ...r); });
  };

  // glass doors drawn flush on a wall that has no opening there: a casing, and the door set as flat panes in the windows'
  // layers (layers.js FACE). u: the middle, from y0, h tall, w wide; o.frame, o.leaf: paints
  F.flushDoor = (fr, u, y0, w, h, { leaf, ...o } = {}) => {   // (leaf: the leaves' paint, or a number: how tall they are)
    const fp = o.frame || P('stone', '#2c3033'), tall = typeof leaf === 'number';
    F.fq(fp, fr, u - w / 2 - 0.1, u + w / 2 + 0.1, y0, y0 + h + 0.1, FACE.frame);
    F.door(fr, u, FACE.glass, { w, h, y0, leaf: tall ? leaf : 2.2, pull: 'bar', flat: 0.4, ...o, frameP: fp, leafP: tall ? fp : leaf || fp });
  };

  // the parts of 0..L that a band y0..y1 runs along when a door { u, w, y0, y1 } on that wall is left free (o: how far it runs past the ends)
  F.beside = (L, door, y0, y1, o = 0) => (door && y1 > door.y0 + 0.01 && y0 < door.y1 ? [[-o, door.u - door.w / 2 - 0.1], [door.u + door.w / 2 + 0.1, L + o]] : [[-o, L + o]]);

  // ---------------------------------------------------------------- walls with openings
  // hole: { u, w, y0, y1, arch?: true (semicircular head above y1), seg?: rise (segmental head), circle?: {r} at (u, y) }
  function holePts(h) {
    if (h.circle) { const p = [], n = 16; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; p.push([h.u + Math.cos(a) * h.r, h.y + Math.sin(a) * h.r]); } return p; }
    const a = h.u - h.w / 2, b = h.u + h.w / 2;
    if (h.arch) { const r = h.w / 2, p = [[a, h.y0], [b, h.y0]]; for (let i = 0; i <= 10; i++) { const t = i / 10 * Math.PI; p.push([h.u + Math.cos(t) * r, h.y1 + Math.sin(t) * r]); } return p; }
    if (h.seg) { const p = [[a, h.y0], [b, h.y0]]; for (let i = 0; i <= 6; i++) { const t = i / 6; p.push([b - t * h.w, h.y1 + Math.sin(t * Math.PI) * h.seg]); } return p; }
    return [[a, h.y0], [b, h.y0], [b, h.y1], [a, h.y1]];
  }
  F.holePts = holePts;
  // A face from u0..u1, y0..y1 in paint p with openings; each opening gets reveals (paint h.rev or p) and glass at h.D
  // (default D). Holes with h.noGlass get no glass (doors drawn separately). Returns nothing.
  F.wall = (p, fr, u0, u1, y0, y1, holes = [], D = 0.22, dep = 0, outline = null) => {
    const sh = new THREE.Shape((outline || [[u0, y0], [u1, y0], [u1, y1], [u0, y1]]).map(([u, y]) => new THREE.Vector2(u, y)));
    for (const h of holes) sh.holes.push(new THREE.Path(holePts(h).map(([u, y]) => new THREE.Vector2(u, y))));
    const g = new THREE.ShapeGeometry(sh); g.translate(0, 0, -dep); g.applyMatrix4(fr.m); geo(p, g);
    for (const h of holes) {
      const pts = holePts(h), n = pts.length, Dh = h.D ?? D;
      let cu = 0, cy = 0; for (const [u, y] of pts) { cu += u; cy += y; } cu /= n; cy /= n;
      for (let i = 0; i < n; i++) {
        const a = pts[i], b = pts[(i + 1) % n], mu = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
        quad(h.rev || p, fr.P(a[0], a[1], dep), fr.P(b[0], b[1], dep), fr.P(b[0], b[1], dep + Dh), fr.P(a[0], a[1], dep + Dh), [fr.d[0] * (cu - mu), cy - my, fr.d[2] * (cu - mu)]);
      }
      if (!h.noGlass) F.fpoly(GL, fr, pts, dep + Dh);
    }
  };
  const GL = P('glass', '-');
  F.GL = GL;
  // window frame and glazing bars inside an opening h at depth D: border t, cols x rows lights, meeting rail if 'meet'
  F.sash = (p, fr, h, D = 0.22, { cols = 2, rows = 2, t = 0.07, bar = 0.035, meet = true } = {}) => {
    const dep = D - 0.03, a = h.u - h.w / 2, b = h.u + h.w / 2, y0 = h.y0, y1 = h.y1;
    const q = (u0, u1, ya, yb) => F.fq(p, fr, u0, u1, ya, yb, dep);
    q(a, a + t, y0, y1); q(b - t, b, y0, y1); q(a, b, y0, y0 + t); q(a, b, y1 - t, y1);
    for (let i = 1; i < cols; i++) { const u = a + (b - a) * i / cols; q(u - bar / 2, u + bar / 2, y0, y1); }
    for (let j = 1; j < rows; j++) { const y = y0 + (y1 - y0) * j / rows, hb = meet && j * 2 === rows ? bar * 1.4 : bar / 2; q(a, b, y - hb, y + hb); }
    if (h.arch) {           // radiating bars in the fanlight
      const r = h.w / 2, yc = y1;
      for (let i = 0; i < 10; i++) { const t0 = i / 10 * Math.PI, t1 = (i + 1) / 10 * Math.PI; const A0 = [h.u + Math.cos(t0) * r, yc + Math.sin(t0) * r], A1 = [h.u + Math.cos(t1) * r, yc + Math.sin(t1) * r]; const B0 = [h.u + Math.cos(t0) * (r - t), yc + Math.sin(t0) * (r - t)], B1 = [h.u + Math.cos(t1) * (r - t), yc + Math.sin(t1) * (r - t)]; quad(p, fr.P(...A0, dep), fr.P(...A1, dep), fr.P(...B1, dep), fr.P(...B0, dep), fr.n); }
      for (const k of [-0.5, 0, 0.5]) { const ang = Math.PI / 2 + k * 1.1; const e = [h.u + Math.cos(ang) * r, yc + Math.sin(ang) * r]; const du = e[0] - h.u, dy = e[1] - yc, L = Math.hypot(du, dy), pu = -dy / L * bar / 2, py = du / L * bar / 2; quad(p, fr.P(h.u + pu, yc + py, dep), fr.P(h.u - pu, yc - py, dep), fr.P(e[0] - pu, e[1] - py, dep), fr.P(e[0] + pu, e[1] + py, dep), fr.n); }
    }
  };
  // a semicircular moulding band round an arch head (flat, proud of the face)
  F.archBand = (p, fr, u, ys, r0, r1, proud = 0.06, seg = 10) => {
    const pts = [];
    for (let i = 0; i <= seg; i++) { const t = i / seg * Math.PI; pts.push([u + Math.cos(t) * r1, ys + Math.sin(t) * r1]); }
    for (let i = seg; i >= 0; i--) { const t = i / seg * Math.PI; pts.push([u + Math.cos(t) * r0, ys + Math.sin(t) * r0]); }
    F.fpoly(p, fr, pts, -proud);
    for (let i = 0; i < seg; i++) {
      const t0 = i / seg * Math.PI, t1 = (i + 1) / seg * Math.PI;
      const a = [u + Math.cos(t0) * r1, ys + Math.sin(t0) * r1], b = [u + Math.cos(t1) * r1, ys + Math.sin(t1) * r1];
      quad(p, fr.P(a[0], a[1], 0), fr.P(b[0], b[1], 0), fr.P(b[0], b[1], -proud), fr.P(a[0], a[1], -proud), [fr.d[0] * (a[0] - u), a[1] - ys, fr.d[2] * (a[0] - u)]);
    }
  };
  // a ring moulding round an oculus
  F.ringBand = (p, fr, u, y, r0, r1, proud = 0.06, seg = 16) => {
    for (let i = 0; i < seg; i++) {
      const t0 = i / seg * Math.PI * 2, t1 = (i + 1) / seg * Math.PI * 2;
      const A = (r, t) => [u + Math.cos(t) * r, y + Math.sin(t) * r];
      quad(p, fr.P(...A(r0, t0), -proud), fr.P(...A(r1, t0), -proud), fr.P(...A(r1, t1), -proud), fr.P(...A(r0, t1), -proud), fr.n);
      quad(p, fr.P(...A(r1, t0), 0), fr.P(...A(r1, t1), 0), fr.P(...A(r1, t1), -proud), fr.P(...A(r1, t0), -proud), [fr.d[0] * Math.cos(t0 + 0.2), Math.sin(t0 + 0.2), fr.d[2] * Math.cos(t0 + 0.2)]);
    }
  };
  // standard punched window: opening (pushed to holes) + sash + optional sill and lintel boxes in paint 'trim'
  F.win = (holes, fr, u, y0, y1, w, o = {}) => {
    const h = { u, w, y0, y1, arch: o.arch, seg: o.seg, D: o.D, rev: o.rev };
    holes.push(h);
    if (o.sash !== false) F.sash(o.frameP || o.trim, fr, h, o.D ?? 0.22, o.sashOpt || {});
    if (o.sill !== false && o.trim) F.fbox(o.trim, fr, u - w / 2 - (o.sillX ?? 0.08), u + w / 2 + (o.sillX ?? 0.08), y0 - (o.sillH ?? 0.12), y0, -(o.sillD ?? 0.08), 0.06);
    if (o.lintel && o.trim) F.fbox(o.lintel.p || o.trim, fr, u - w / 2 - (o.lintel.x ?? 0.12), u + w / 2 + (o.lintel.x ?? 0.12), y1 + (o.arch ? w / 2 : 0), y1 + (o.arch ? w / 2 : 0) + (o.lintel.h ?? 0.3), -(o.lintel.d ?? 0.05), 0.02);
    if (o.key && o.trim) F.fbox(o.trim, fr, u - 0.16, u + 0.16, y1 - 0.05, y1 + (o.lintel?.h ?? 0.3) + 0.06, -0.09, 0.02);
    return h;
  };
  // A wall u0..u1 x y0..y1 of regular window bays: rows = [{ y0, y1, w, o (F.win options), skip?(k, u) }],
  // bay pitch ~bay (rounded to fit), extra = [holes] added by the caller. Returns the bay centres.
  F.punch = (p, fr, u0, u1, y0, y1, { bay = 3.4, rows = [], extra = [], margin = 0, D = 0.22, skipBay = null } = {}) => {
    const L = u1 - u0 - 2 * margin, n = Math.max(1, Math.round(L / bay)), b = L / n, holes = extra.slice(), us = [];
    if (L > 1.2) for (let k = 0; k < n; k++) {
      const u = u0 + margin + b * (k + 0.5); us.push(u);
      if (skipBay && skipBay(k, u, n)) continue;
      for (const r of rows) if (!r.skip || !r.skip(k, u, n)) F.win(holes, fr, u, r.y0, r.y1, r.w, r.o || {});
    }
    F.wall(p, fr, u0, u1, y0, y1, holes, D);
    return us;
  };
  // a straight band (string course / water table / cornice) along a ring, proud by 'out' metres
  F.band = (p, ring, y0, y1, out = 0.05) => F.ext(p, kit.offset(ring, out), y0, y1);

  // ---------------------------------------------------------------- roofs
  // rectangular hipped (or gabled) roof over x0..x1, z0..z1 at eave height y (wall plane), pitch = rise/run,
  // overhang ov. type 'hip' | 'gable' | 'hipgable' (hip with a short ridge). axis: ridge direction ('x' | 'z', default the
  // long side). For gables, gableP paints the end triangles (in the wall planes). fascia: paint for an eave band.
  F.roof = (p, x0, x1, z0, z1, y, o = {}) => {
    const { pitch = 0.7, ov = 0.5, type = 'hip', fascia = null, fh = 0.22, soffit = null } = o;
    const axis = o.axis || ((x1 - x0) >= (z1 - z0) ? 'x' : 'z');
    // work in (s along ridge, t across) then map
    const sA = axis === 'x' ? [x0, x1] : [z0, z1], tA = axis === 'x' ? [z0, z1] : [x0, x1];
    const tc = (tA[0] + tA[1]) / 2, half = (tA[1] - tA[0]) / 2 + ov, rise = half * pitch;
    const yE = y - ov * pitch, yR = yE + rise;
    const inset = type === 'gable' ? 0 : type === 'hipgable' ? half * 0.5 : half;
    const s0 = sA[0] - ov, s1 = sA[1] + ov, r0 = Math.min((s0 + s1) / 2, s0 + inset), r1 = Math.max((s0 + s1) / 2, s1 - inset);
    const M = (s, t, yy) => (axis === 'x' ? [s, yy, t] : [t, yy, s]);
    const nrm = (ds, dt, dy) => (axis === 'x' ? [ds, dy, dt] : [dt, dy, ds]);
    // two long slopes
    quad(p, M(s0, tA[0] - ov, yE), M(s1, tA[0] - ov, yE), M(r1, tc, yR), M(r0, tc, yR), nrm(0, -1, 1));
    quad(p, M(s1, tA[1] + ov, yE), M(s0, tA[1] + ov, yE), M(r0, tc, yR), M(r1, tc, yR), nrm(0, 1, 1));
    if (type === 'gable') {
      for (const [s, sd] of [[sA[0], -1], [sA[1], 1]]) tri(o.gableP || p, M(s, tA[0], y), M(s, tA[1], y), M(s, tc, yR), nrm(sd, 0, 0));
      // the overhang past the gable: a verge board 18 cm deep, cut level with the eave, and the slab's underside behind it
      const bt = Math.min(0.18, rise * 0.5), tb = half - bt / pitch;      // (tb: how far out the slanted underside reaches)
      for (const [s, si, sd] of [[s0, sA[0], -1], [s1, sA[1], 1]]) for (const k of [-1, 1]) {
        quad(p, M(s, tc + k * half, yE), M(s, tc + k * tb, yE), M(s, tc, yR - bt), M(s, tc, yR), nrm(sd, 0, 0));
        if (soffit !== false && ov > 0) quad(soffit || fascia || p, M(s, tc + k * tb, yE), M(si, tc + k * tb, yE), M(si, tc, yR - bt), M(s, tc, yR - bt), nrm(0, k, -1));
      }
    } else {
      tri(p, M(s0, tA[1] + ov, yE), M(s0, tA[0] - ov, yE), M(r0, tc, yR), nrm(-1, 0, 1));
      tri(p, M(s1, tA[0] - ov, yE), M(s1, tA[1] + ov, yE), M(r1, tc, yR), nrm(1, 0, 1));
    }
    // soffit and fascia
    const ring = axis === 'x' ? F.rr(x0 - ov, x1 + ov, z0 - ov, z1 + ov) : F.rr(x0 - ov, x1 + ov, z0 - ov, z1 + ov);
    const sofP = soffit || fascia || p, vb = 0.18;   // (vb: how deep the verge boards are)
    if (type === 'gable') {   // boxed eaves as deep as the verge boards, and a sloping soffit along the verges at their foot
      if (!fascia) for (const [a, b, e, td] of [[tA[0] - ov, tA[0], tA[0] - ov, -1], [tA[1], tA[1] + ov, tA[1] + ov, 1]]) {
        quad(sofP, M(s0, a, yE - vb), M(s1, a, yE - vb), M(s1, b, yE - vb), M(s0, b, yE - vb), [0, -1, 0]);
        quad(p, M(s0, e, yE - vb), M(s1, e, yE - vb), M(s1, e, yE), M(s0, e, yE), nrm(0, td, 0));
      }
      for (const [a, b] of [[s0, sA[0]], [sA[1], s1]]) for (const t of [tA[0] - ov, tA[1] + ov]) quad(sofP, M(a, t, yE - vb), M(b, t, yE - vb), M(b, tc, yR - vb), M(a, tc, yR - vb), [0, -1, 0]);
    } else if (soffit !== false) F.flatPoly(sofP, ring, yE, -1, [F.rr(x0, x1, z0, z1)]);
    if (fascia) F.ext(fascia, ring, yE - fh, yE);
    return { yE, yR, rise, half, axis, tc, y, pitch, ov };
  };
  // hipped roof on any (wound) outline: eaves on an outward offset 'ov' at the wall top y, slopes rising 'pitch' per
  // metre to a flat deck inset 'inset' metres. Soffit under the overhang, fascia round it.
  F.slopeRoof = (ring, y, { ov = 0.45, inset = 4, pitch = 0.6, p, soffit = null, deck = null, fascia = null } = {}) => {
    const r = F.wind(ring), n = r.length, out = kit.offset(r, ov), yE = y - ov * pitch;
    const inn = kit.offset(r, -inset), away = (q) => { let m = 1e9; for (let i = 0; i < n; i++) { const a = r[i], b = r[(i + 1) % n], dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((q[0] - a[0]) * dx + (q[1] - a[1]) * dz) / (dx * dx + dz * dz || 1))); m = Math.min(m, Math.hypot(q[0] - a[0] - t * dx, q[1] - a[1] - t * dz)); } return m; };
    let d = inset, yT = y + d * pitch;
    if (inn.every(q => kit.inside(r, q[0], q[1]) && away(q) > inset - 0.05)) {
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n, a = r[i], b = r[j], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 1e-3) continue;
        quad(p, [out[i][0], yE, out[i][1]], [out[j][0], yE, out[j][1]], [inn[j][0], yT, inn[j][1]], [inn[i][0], yT, inn[i][1]], [-(b[1] - a[1]) / L, 1, (b[0] - a[0]) / L]);
      }
      F.flatPoly(deck || p, inn, yT);
    } else {
      // wings joined by a neck, notches narrower than the slopes: the inset sides cross over and the roof would turn
      // inside out. The decks are what is really that far from every wall, the slopes the band between them and the eaves.
      let decks = kit.inset(r, d); while (!decks.length && d > 0.6) decks = kit.inset(r, d *= 0.8);
      yT = y + d * pitch;
      // (the eaves are a strip of their own down from the wall's top: a slope drawn straight from deck to eaves cut below it)
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n, a = r[i], b = r[j], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 1e-3 || ov < 0.01) continue;
        quad(p, [out[i][0], yE, out[i][1]], [out[j][0], yE, out[j][1]], [b[0], y, b[1]], [a[0], y, a[1]], [-(b[1] - a[1]) / L, 1, (b[0] - a[0]) / L]);
      }
      const g = new THREE.ShapeGeometry(Object.assign(new THREE.Shape(r.map(([x, z]) => new THREE.Vector2(x, -z))), { holes: decks.map(h => new THREE.Path(h.map(([x, z]) => new THREE.Vector2(x, -z)))) }));
      const v = g.attributes.position; for (let i = 0; i < v.count; i++) v.setXYZ(i, v.getX(i), i < n ? y : yT, -v.getY(i));
      const flat = g.toNonIndexed(); flat.computeVertexNormals(); geo(p, flat);
      for (const q of decks) F.flatPoly(deck || p, q, yT);
    }
    if (soffit && ov > 0.05) F.flatPoly(soffit, out, yE, -1, [kit.offset(r, -0.02)]);
    if (fascia && ov > 0.05) F.ext(fascia, out, yE - 0.22, yE, [kit.offset(r, ov - 0.06)]);
    return { yE, yT, pitch, y, inset: d };
  };
  // the largest safe hip inset for a ring: under half its narrowest width (probed along each edge's inward normal)
  F.safeInset = (ring, cap = 6) => {
    const r = F.wind(ring); let m = cap;
    for (let i = 0; i < r.length; i++) {
      const a = r[i], b = r[(i + 1) % r.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 2.5) continue;
      const mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2, nx = (b[1] - a[1]) / L, nz = -(b[0] - a[0]) / L;   // inward
      for (let d = 0.5; d < cap * 2; d += 0.5) if (!kit.inside(r, mx + nx * d, mz + nz * d)) { m = Math.min(m, d * 0.45); break; }
    }
    return Math.max(0.6, m);
  };
  // height of a roof built by F.roof at horizontal inward distance s from the eave wall line (for dormers/chimneys)
  F.roofY = (r, s) => r.y + s * r.pitch;
  // gabled dormer on a roof slope, in wall frame fr (the eave wall below it): centred at u, sill at yb, w wide,
  // front wall h tall, set back sb from the wall face; roof pitch rp. Paints: wallP (cheeks/front), roofP, trimP.
  F.dormer = (fr, u, yb, w, h, sb, { wallP, roofP, trimP, pitchBack = 0.7, yEave, rp = 0.9, arch = false, win = true, depth = null }) => {
    // how deep the dormer must reach back to meet the main roof slope (which rises pitchBack per metre from yEave at the face)
    const top = yb + h, back = depth ?? Math.max(sb + 0.5, (top + 0.3 - yEave) / pitchBack + 0.3);
    const hw = w / 2;
    // body
    F.fbox(wallP, fr, u - hw, u + hw, yb - 0.6, top, sb, back);
    // window in the front
    const ww = w - 0.5, wy0 = yb + 0.12, wy1 = top - 0.15 - (arch ? ww / 2 : 0);
    if (win) {
      F.fq(GL, fr, u - ww / 2, u + ww / 2, wy0, wy1, sb - 0.02);
      if (arch) { const pts = []; for (let i = 0; i <= 8; i++) { const t = i / 8 * Math.PI; pts.push([u + Math.cos(t) * ww / 2, wy1 + Math.sin(t) * ww / 2]); } F.fpoly(GL, fr, pts, sb - 0.02); }
      const tq = (a, b, c, d) => F.fq(trimP, fr, a, b, c, d, sb - 0.04);
      tq(u - ww / 2 - 0.08, u - ww / 2, wy0, wy1); tq(u + ww / 2, u + ww / 2 + 0.08, wy0, wy1); tq(u - ww / 2, u + ww / 2, wy0 - 0.08, wy0);
      tq(u - 0.025, u + 0.025, wy0, wy1); tq(u - ww / 2, u + ww / 2, (wy0 + wy1) / 2 - 0.03, (wy0 + wy1) / 2 + 0.03);
      if (!arch) tq(u - ww / 2, u + ww / 2, wy1, wy1 + 0.08);
    }
    // little gable roof: ridge runs inward
    const rh = (hw + 0.15) * rp, ov = 0.15;
    const A = (du, y, d) => fr.P(u + du, y, d);
    quad(roofP, A(-hw - ov, top, sb - ov), A(-hw - ov, top, back), A(0, top + rh, back), A(0, top + rh, sb - ov), [-fr.d[0], 1, -fr.d[2]]);
    quad(roofP, A(hw + ov, top, back), A(hw + ov, top, sb - ov), A(0, top + rh, sb - ov), A(0, top + rh, back), [fr.d[0], 1, fr.d[2]]);
    // front pediment
    tri(trimP, A(-hw, top, sb - 0.01), A(hw, top, sb - 0.01), A(0, top + rh - 0.1, sb - 0.01), fr.n);
    F.fbox(trimP, fr, u - hw - 0.1, u + hw + 0.1, top - 0.12, top, sb - 0.12, sb + 0.1);
    for (const k of [-1, 1]) F.beam(trimP, A(k * (hw + ov), top - 0.02, sb - ov - 0.02), A(0, top + rh - 0.02, sb - ov - 0.02), 0.12, 0.14, [fr.n[0], 0, fr.n[2]]);
  };
  // chimney: box + corbelled cap
  F.chimney = (p, capP, x, z, w, d, y0, y1, ry = 0) => {
    F.boxr(p, x, z, w, d, y0, y1, ry);
    F.boxr(p, x, z, w + 0.2, d + 0.2, y1 - 0.5, y1 - 0.3, ry);
    F.boxr(capP, x, z, w + 0.16, d + 0.16, y1, y1 + 0.14, ry);
    F.boxr(P('glass', '-'), x, z, w - 0.25, d - 0.25, y1 + 0.13, y1 + 0.15, ry);
  };
  // flat roof inside a ring: membrane at y, parapet coping band (paint copeP) from y to yTop, inward t
  F.flatRoof = (ring, y, yTop, { roofP, copeP, wallP = null, t = 0.3, out = 0.04 } = {}) => {
    const r = F.wind(ring);
    F.flatPoly(roofP, kit.offset(r, -t * 0.5), y);
    if (wallP && yTop - 0.1 > y) F.ext(wallP, kit.offset(r, -0.001), y, yTop - 0.1, [kit.offset(r, -t)]);
    else if (yTop - 0.1 > y + 0.02) F.ringWalls(kit.offset(r, -t), (fr) => F.bq(copeP, fr, 0, fr.L, y, yTop - 0.1));   // the parapet's back, seen from the roof
    F.ext(copeP, kit.offset(r, out), yTop - 0.1, yTop, [kit.offset(r, -t - 0.02)]);
  };
  // rooftop box (mechanical unit / penthouse) in local coords
  F.rtu = (p, x, z, w, d, y, h, ry = 0) => { F.boxr(p, x, z, w, d, y, y + h, ry); };

  // ---------------------------------------------------------------- lettering (the stroke font above)
  // text centred on uc, baseline yb, cap height hgt, letter pitch, at depth dep (negative = proud)
  F.letters = (p, fr, text, uc, yb, hgt, pitch, dep = -0.02, stroke = 0.14) => {
    const lw = Math.min(pitch * 0.78, hgt * 0.72), t = hgt * stroke;
    let u = uc - pitch * text.length / 2;
    for (const ch of text.toUpperCase()) {
      const s = FONT[ch], o = u + (pitch - lw) / 2;
      if (s) for (const [x0, y0, x1, y1] of s) {
        let ua = o + x0 * lw, ya = yb + y0 * hgt, ub = o + x1 * lw, yb2 = yb + y1 * hgt;
        let du = ub - ua, dy = yb2 - ya; const L = Math.hypot(du, dy) || 1; du /= L; dy /= L;
        ua -= du * t / 2; ya -= dy * t / 2; ub += du * t / 2; yb2 += dy * t / 2;
        const pu = -dy * t / 2, py = du * t / 2;
        quad(p, fr.P(ua + pu, ya + py, dep), fr.P(ua - pu, ya - py, dep), fr.P(ub - pu, yb2 - py, dep), fr.P(ub + pu, yb2 + py, dep), fr.n);
      }
      u += pitch;
    }
  };

  // ---------------------------------------------------------------- site furniture
  // a flight of n steps in front of a wall frame: u0..u1, rising to yTop at the wall, each 'run' deep
  F.steps = (p, fr, u0, u1, yTop, n, run = 0.32, d0 = 0) => {
    for (let i = 0; i < n; i++) F.fbox(p, fr, u0, u1, 0, yTop * (n - i) / n, d0 - run * (i + 1), d0 - run * i + (i === 0 ? 0.3 : 0.01));
  };
  F.rail = (p, a, b, y0, h = 0.95) => { F.beam(p, [a[0], y0[0] + h, a[1]], [b[0], y0[1] + h, b[1]], 0.05, 0.05); for (const [q, yy] of [[a, y0[0]], [b, y0[1]]]) F.cyl(p, 0.025, 0.025, h, q[0], yy, q[1], 6); };
  F.tree = (x, y, z, h, k = 'maple') => { const [wx, wz] = F.W(x, z); kit.tree(wx, y, wz, h, k); };
  F.shrub = (x, y, z, h, w, t) => { const [wx, wz] = F.W(x, z); kit.shrub(wx, y, wz, h, w, t); };
  F.colBox = (x0, x1, z0, z1, h) => { const [cx, cz] = F.W((x0 + x1) / 2, (z0 + z1) / 2); kit.collideBox(cx, cz, x1 - x0, z1 - z0, -S.phi, h); };
  F.colPoly = (ring, h) => kit.collidePoly(ring.map(([x, z]) => F.W(x, z)), h);

  // ---------------------------------------------------------------- output
  // (finishSteps: the same as a generator, pausing between buckets, for a build that yields; finish runs it straight through)
  F.finish = () => { const it = F.finishSteps(); let r = it.next(); while (!r.done) r = it.next(); return r.value; };
  F.finishSteps = function* () {
    const mats = {
      brick: kit.material({ color: '#ffffff', kind: 0, vertexColors: true }),
      stone: kit.material({ color: '#ffffff', kind: 2, rough: 0.8, vertexColors: true }),
      glass: kit.material({ color: '#1f272d', kind: 4 }),
      roof: kit.material({ color: '#ffffff', kind: 6, rough: 0.75, vertexColors: true }),
    };
    const group = new THREE.Group();
    for (const [k, B] of Object.entries(BK)) {
      const gs = B.g.slice();
      for (const [c, T] of B.t) {
        if (!T.length) continue;
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(T.done(), 3)); g.computeVertexNormals();
        if (B.vc) kit.tint(g, c); gs.push(g);
        yield;
      }
      if (!gs.length) continue;
      yield;
      for (const g of gs) if (!g.attributes.normal) g.computeVertexNormals();
      group.add(yield* kit.mergeSteps(gs, mats[k]));
      yield;
    }
    for (const B of Object.values(BK)) { B.t.clear(); B.g.length = 0; }
    return group;
  };
  // ---------------------------------------------------------------- a flat window, its layers at layers.js FACE depths
  // in front of the wall face D (0, or the face of a panel it sits on): frame plate round the glass, the glass, a head
  // shadow, and as asked a mullion (o.mull), a meeting rail (o.rail: its height as a share), a sill, a lintel (o.lh tall)
  // and shutters. pt: the paints { frame, glass, shadow }; o.frame overrides pt.frame. o.lite: frame, glass and mullion only.
  F.window = (fr, u, y0, y1, w, pt, o = {}) => {
    const t = o.t ?? 0.08, a = u - w / 2, b = u + w / 2, D = o.dep || 0, fp = o.frame || pt.frame;
    F.fq(fp, fr, a - t, b + t, y0 - t, y1 + t, D + FACE.frame);
    F.fq(pt.glass, fr, a, b, y0, y1, D + FACE.glass);
    if (o.lite) { if (o.mull) F.fq(fp, fr, u - 0.035, u + 0.035, y0, y1, D + FACE.bars); return; }
    F.fq(pt.shadow, fr, a, b, y1 - 0.13, y1, D + FACE.bars);
    if (o.mull) F.fq(fp, fr, u - 0.035, u + 0.035, y0, y1 - 0.13, D + FACE.bars);
    if (o.rail) { const y = y0 + (y1 - y0) * o.rail; F.fq(fp, fr, a, b, y - 0.035, y + 0.035, D + FACE.bars); }
    if (o.sill) F.fq(o.sill, fr, a - t - 0.07, b + t + 0.07, y0 - t - 0.12, y0 - t + 0.005, D + FACE.sill);
    if (o.lintel) F.fq(o.lintel, fr, a - t - 0.12, b + t + 0.12, y1 + t, y1 + t + (o.lh ?? 0.24), D + FACE.lintel);
    if (o.shut) for (const s of [-1, 1]) F.fq(o.shut, fr, u + s * (w / 2 + t + 0.02) - (s < 0 ? w * 0.45 : 0), u + s * (w / 2 + t + 0.02) + (s > 0 ? w * 0.45 : 0), y0 - t, y1 + t, D + FACE.frame);
  };

  return F;
}
