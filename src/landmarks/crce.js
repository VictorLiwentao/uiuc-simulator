// Campus Recreation Center East (CRCE, 1102 W Gregory Drive; 1988, renovated and expanded 2003-05 by VOA Associates).
// From photos (Wikimedia Commons "UIUC CRCE", the campus recreation exterior photo, the architect's portfolio shots):
// red-orange running-bond brick on a cream cast-stone water table, brick pilasters with cast-stone caps, punched
// two-light windows in cast-stone surrounds, a deep white metal cornice and low blue-grey standing-seam hip roofs.
// The octagonal entrance rotunda stands at the south edge on Gregory Drive: brick piers between its facets, a very
// tall white-mullioned window over a white spandrel band in each exposed facet (glowing warm at dusk), a brick frieze
// with cast-stone key blocks, the white cornice, and a two-tier hip roof stepping up to a small flat top. The main
// doors are recessed in the base of the south facet under a flat white band; the black monument sign stands just to
// the west. The natatorium wing (south-west) carries white aluminium louvre sunshades on steel outriggers over its
// upper windows; in front of it the sun deck, fenced with wavy grey metal panels between brick piers that carry white
// globe lights. The gym block (south-east) and the north range (MAC gym and multipurpose rooms) follow OSM; their
// north and east faces are inferred in the same language. Walk in at the south doors (src/interiors/crce.js).
import { GROUND } from '../layers.js';
import { fogify, U } from '../env.js';

export const meta = {
  name: 'Campus Recreation Center East',
  osm: ['w137918168'],
  flyover: { r: 95, h: 38, y: 9, a0: 2.6, center: [448.0, 300.0] },
};

// plan (world metres, x east, z south)
const RC = [448.75, 325.0], RA = 9.0;        // rotunda centre and apothem (the S facet on the OSM line z 333.9)
const DOOR = { x0: 446.6, x1: 450.9, z: 332.85 };   // the recessed entrance (glass line)

export function build(kit) {
  const T = kit.THREE;
  const V3 = T.Vector3;

  // ---------------------------------------------------------------- buckets
  const mk = () => ({ g: [], t: [], c: [], w: [], r: [] });
  const BR = mk(), ST = mk(), TR = mk(), GL = mk(), LG = mk();
  const COL = {
    brick: '#b85a3f', brickD: '#9c4733', stone: '#dccfb2', stoneD: '#cbbd9e', white: '#eef0ec', roof: '#7b93a5', seam: '#93a9b8',
    fence: '#8b959e', black: '#1b1d20', mull: '#f2f3f0', conc: '#c9c5bb', soil: '#4a3a2c', membrane: '#8c8f91',
  };
  let curC = null, curWin = null;   // curWin: { id, cx, cz, wb, wt, hw } for a glass pane lit as one room after dark
  // raw triangles with a hint normal (winding fixed to face it), colour per bucket call
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const crs = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cOf = (M, hex) => new T.Color(hex || curC || '#ffffff');
  function tri(M, a, b, c, hint, hex) {
    const col = cOf(M, hex);
    if (hint && dot(crs(sub(b, a), sub(c, a)), hint) < 0) M.t.push(...a, ...c, ...b); else M.t.push(...a, ...b, ...c);
    for (let i = 0; i < 3; i++) M.c.push(col.r, col.g, col.b);
    if (M === GL) {
      const n = M.t.length / 3;
      for (let i = n - 3; i < n; i++) {
        const W = curWin, y = M.t[i * 3 + 1];
        if (W) { M.w.push(W.id, Math.max(0, Math.min(1, (y - W.wb) / (W.wt - W.wb))), W.hw); M.r.push(W.cx, W.cz, W.wb, W.wt); } else { M.w.push(0, 0, 0); M.r.push(0, 0, 0, 1); }
      }
    }
  }
  const quad = (M, a, b, c, d, hint, hex) => { tri(M, a, b, c, hint, hex); tri(M, a, c, d, hint, hex); };
  const add = (M, g, hex) => { M.g.push(kit.tint(g.index ? g.toNonIndexed() : g, hex || curC || '#ffffff')); };
  const box = (M, x0, x1, y0, y1, z0, z1, hex) => add(M, kit.box(x1 - x0, y1 - y0, z1 - z0, (x0 + x1) / 2, y0, (z0 + z1) / 2), hex);
  function beam(M, p, q, a, b, hex, up = [0, 1, 0]) {
    const P = new V3(...p), Q = new V3(...q), L = P.distanceTo(Q); if (L < 1e-4) return;
    const g = new T.BoxGeometry(a, b, L);
    g.applyMatrix4(new T.Matrix4().lookAt(P, Q, new V3(...up)));
    g.translate((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2); add(M, g, hex);
  }
  const rod = (M, p, q, r, hex, seg = 6) => {
    const d = new V3(q[0] - p[0], q[1] - p[1], q[2] - p[2]), L = d.length(); if (L < 1e-4) return;
    const g = new T.CylinderGeometry(r, r, L, seg, 1, true);
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new V3(0, 1, 0), d.normalize()));
    g.translate((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2); add(M, g, hex);
  };
  // planar polygon (roof planes): triangulated in plan, facing hint
  function poly3(M, pts, hint, hex) {
    const t = T.ShapeUtils.triangulateShape(pts.map(p => new T.Vector2(p[0], p[2])), []);
    for (const [a, b, c] of t) tri(M, pts[a], pts[b], pts[c], hint, hex);
  }

  // ---------------------------------------------------------------- wall frames
  // fr(px, pz, nx, nz): u runs along the face to the right seen from outside, d outward, P(u, y, d)
  function frame(px, pz, nx, nz) {
    const ux = nz, uz = -nx;
    const m = new T.Matrix4().makeBasis(new V3(ux, 0, uz), new V3(0, 1, 0), new V3(nx, 0, nz)).setPosition(px, 0, pz);
    return { m, n: [nx, 0, nz], u: [ux, 0, uz], ry: Math.atan2(nx, nz), P: (u, y, d = 0) => [px + ux * u + nx * d, y, pz + uz * u + nz * d] };
  }
  // a box in a frame: u0..u1 along, y0..y1, d0..d1 outward
  function fbox(M, fr, u0, u1, y0, y1, d0, d1, hex) {
    const c = fr.P((u0 + u1) / 2, y0, (d0 + d1) / 2);
    add(M, kit.box(u1 - u0, y1 - y0, d1 - d0, c[0], y0, c[2], fr.ry), hex);
  }
  const fq = (M, fr, u0, u1, y0, y1, d, hex) => quad(M, fr.P(u0, y0, d), fr.P(u1, y0, d), fr.P(u1, y1, d), fr.P(u0, y1, d), fr.n, hex);
  // a box against a wall with only the listed faces: f front (at d1), l / r ends, t top, b bottom
  function pbox(M, fr, u0, u1, y0, y1, d0, d1, faces = 'flrtb', hex) {
    const P = fr.P, n = fr.n, u = fr.u;
    if (faces.includes('f')) quad(M, P(u0, y0, d1), P(u1, y0, d1), P(u1, y1, d1), P(u0, y1, d1), n, hex);
    if (faces.includes('l')) quad(M, P(u0, y0, d0), P(u0, y0, d1), P(u0, y1, d1), P(u0, y1, d0), [-u[0], 0, -u[2]], hex);
    if (faces.includes('r')) quad(M, P(u1, y0, d0), P(u1, y0, d1), P(u1, y1, d1), P(u1, y1, d0), u, hex);
    if (faces.includes('t')) quad(M, P(u0, y1, d0), P(u1, y1, d0), P(u1, y1, d1), P(u0, y1, d1), [0, 1, 0], hex);
    if (faces.includes('b')) quad(M, P(u0, y0, d0), P(u1, y0, d0), P(u1, y0, d1), P(u0, y0, d1), [0, -1, 0], hex);
  }
  // a wall face with rectangular holes ({u0, u1, y0, y1, D?, glass?}), reveals and glass set back D
  function wallH(M, fr, u0, u1, y0, y1, holes = [], D = 0.22, rev = null) {
    const sh = new T.Shape([new T.Vector2(u0, y0), new T.Vector2(u1, y0), new T.Vector2(u1, y1), new T.Vector2(u0, y1)]);
    for (const h of holes) sh.holes.push(new T.Path([new T.Vector2(h.u0, h.y0), new T.Vector2(h.u1, h.y0), new T.Vector2(h.u1, h.y1), new T.Vector2(h.u0, h.y1)].reverse()));
    const g = new T.ShapeGeometry(sh); g.applyMatrix4(fr.m); add(M, g);
    for (const h of holes) {
      const dd = h.D ?? D, R = h.rev || rev || M; if (!h.rc && R === ST) h.rc = COL.stone;
      quad(R, fr.P(h.u0, h.y0), fr.P(h.u0, h.y1), fr.P(h.u0, h.y1, -dd), fr.P(h.u0, h.y0, -dd), fr.u, h.rc);
      quad(R, fr.P(h.u1, h.y0), fr.P(h.u1, h.y1), fr.P(h.u1, h.y1, -dd), fr.P(h.u1, h.y0, -dd), [-fr.u[0], 0, -fr.u[2]], h.rc);
      quad(R, fr.P(h.u0, h.y0), fr.P(h.u1, h.y0), fr.P(h.u1, h.y0, -dd), fr.P(h.u0, h.y0, -dd), [0, 1, 0], h.rc);
      quad(R, fr.P(h.u0, h.y1), fr.P(h.u1, h.y1), fr.P(h.u1, h.y1, -dd), fr.P(h.u0, h.y1, -dd), [0, -1, 0], h.rc);
      if (h.glass !== false) { if (h.win) { const c = fr.P((h.u0 + h.u1) / 2, 0, -dd); curWin = { ...h.win, cx: c[0], cz: c[2], hw: (h.u1 - h.u0) / 2 }; } fq(GL, fr, h.u0, h.u1, h.y0, h.y1, -dd, '#ffffff'); curWin = null; }
    }
  }
  // white mullions and rails in an opening (cols x rows lights), at depth -D + 0.04
  function mullions(fr, h, cols, rows, D, t = 0.07) {
    const d = -(h.D ?? D) + 0.04, w = h.u1 - h.u0, hh = h.y1 - h.y0;
    fq(TR, fr, h.u0, h.u0 + t, h.y0, h.y1, d, COL.mull); fq(TR, fr, h.u1 - t, h.u1, h.y0, h.y1, d, COL.mull);
    fq(TR, fr, h.u0 + t, h.u1 - t, h.y0, h.y0 + t, d, COL.mull); fq(TR, fr, h.u0 + t, h.u1 - t, h.y1 - t, h.y1, d, COL.mull);
    for (let i = 1; i < cols; i++) { const u = h.u0 + w * i / cols; pbox(TR, fr, u - t / 2, u + t / 2, h.y0 + t, h.y1 - t, d - 0.04, d + 0.012, 'flr', COL.mull); }
    for (let j = 1; j < rows; j++) { const y = h.y0 + hh * j / rows; fq(TR, fr, h.u0 + t, h.u1 - t, y - t / 2.4, y + t / 2.4, d + 0.006, COL.mull); }
  }

  // ---------------------------------------------------------------- the wings: brick, stone base, pilasters, windows
  const WT = 0.95;   // top of the cast-stone water table
  // A brick face from u 0..L, y y0..H with bays between pilasters (pil: u positions), windows per bay.
  // o: { up: [y0, y1] upper windows, low: [y0, y1] lower windows (every bay or a predicate), cap: pilaster cap y,
  //      string: stringcourse y, win: window width, base (water table) }
  function wingFace(fr, L, H, pil, o = {}) {
    const holes = [], y0 = o.y0 ?? 0, ww = o.win ?? 2.0;
    const bays = []; for (let i = 0; i < pil.length - 1; i++) bays.push([(pil[i] + pil[i + 1]) / 2, i]);
    for (const [uc, i] of bays) {
      if (o.up && (!o.upIf || o.upIf(i))) holes.push({ u0: uc - ww / 2, u1: uc + ww / 2, y0: o.up[0], y1: o.up[1], k: 'up' });
      if (o.low && (!o.lowIf || o.lowIf(i))) holes.push({ u0: uc - (o.lowW ?? ww) / 2, u1: uc + (o.lowW ?? ww) / 2, y0: o.low[0], y1: o.low[1], k: 'low' });
    }
    curC = COL.brick;
    wallH(BR, fr, 0, L, Math.max(y0, WT), H, holes.filter(h => h.y0 >= Math.max(y0, WT)), 0.24, ST);
    if (y0 < WT) {   // the cast-stone water table, a little proud, with a sloped cap
      curC = COL.stone; pbox(ST, fr, -0.05, L + 0.05, y0, WT - 0.08, -0.05, 0.08, 'flr'); pbox(ST, fr, -0.06, L + 0.06, WT - 0.08, WT, -0.05, 0.12, 'flrtb');
    }
    curC = COL.stone;
    for (const h of holes) {
      const sur = 0.2;
      fq(ST, fr, h.u0 - sur, h.u0, h.y0, h.y1, 0.05); fq(ST, fr, h.u1, h.u1 + sur, h.y0, h.y1, 0.05);
      pbox(ST, fr, h.u0 - sur, h.u1 + sur, h.y1, h.y1 + 0.24, -0.02, 0.07, 'flrtb');
      pbox(ST, fr, h.u0 - sur - 0.06, h.u1 + sur + 0.06, h.y0 - 0.14, h.y0, -0.02, 0.12, 'flrtb');
      mullions(fr, h, 2, h.y1 - h.y0 > 2.2 ? 3 : 2, 0.24);
    }
    if (o.string) { pbox(ST, fr, -0.04, L + 0.04, o.string, o.string + 0.28, -0.02, 0.09, 'ftblr'); }
    // pilasters: brick, proud, with cast-stone caps (and a white post above when there is a sunshade)
    for (const u of pil) {
      if (u < 0.3 || u > L - 0.3) { curC = COL.brick; pbox(BR, fr, u - (u < 0.3 ? 0 : 0.7), u + (u < 0.3 ? 0.7 : 0), Math.max(y0, WT), o.cap, 0, 0.22, u < 0.3 ? 'fr' : 'fl'); }
      else { curC = COL.brick; pbox(BR, fr, u - 0.55, u + 0.55, Math.max(y0, WT), o.cap, 0, 0.26, 'flr'); }
      curC = COL.stone;
      const a = u < 0.3 ? u - 0.04 : u > L - 0.3 ? u - 0.74 : u - 0.62, b = u < 0.3 ? u + 0.74 : u > L - 0.3 ? u + 0.04 : u + 0.62;
      pbox(ST, fr, a, b, o.cap, o.cap + 0.42, -0.02, 0.34, 'flrtb');
      if (y0 < WT) pbox(ST, fr, a + 0.02, b - 0.02, 0, WT + 0.25, -0.02, 0.32, 'flrt');
    }
    curC = null;
    return holes;
  }
  // deep white cornice round a block ring (extruded band), with a small cast-stone course under it
  function cornice(R, E, out = 0.6, h = 0.9) {
    curC = COL.white; add(TR, kit.extrude(kit.offset(R, out), E - h, E));
    curC = COL.stone; add(ST, kit.extrude(kit.offset(R, 0.07), E - h - 0.32, E - h - 0.12));
    curC = null;
  }
  // low hip roof over a rectangle: eave E at the cornice edge (offset o), slope s, standing seams down the slopes
  function hipRoof(x0, z0, x1, z1, E, s = 0.2, o = 0.62) {
    x0 -= o; z0 -= o; x1 += o; z1 += o;
    const W = x1 - x0, D = z1 - z0, h = Math.min(W, D) / 2, R = E + h * s, alongX = W >= D;
    const r0 = alongX ? [x0 + h, R, (z0 + z1) / 2] : [(x0 + x1) / 2, R, z0 + h], r1 = alongX ? [x1 - h, R, (z0 + z1) / 2] : [(x0 + x1) / 2, R, z1 - h];
    const c = { nw: [x0, E, z0], ne: [x1, E, z0], se: [x1, E, z1], sw: [x0, E, z1] };
    curC = COL.roof;
    if (alongX) {
      poly3(TR, [c.nw, c.ne, r1, r0], [0, 1, -s]); poly3(TR, [c.sw, c.se, r1, r0], [0, 1, s]);
      poly3(TR, [c.nw, c.sw, r0], [-s, 1, 0]); poly3(TR, [c.ne, c.se, r1], [s, 1, 0]);
    } else {
      poly3(TR, [c.nw, c.sw, r1, r0], [-s, 1, 0]); poly3(TR, [c.ne, c.se, r1, r0], [s, 1, 0]);
      poly3(TR, [c.nw, c.ne, r0], [0, 1, -s]); poly3(TR, [c.sw, c.se, r1], [0, 1, s]);
    }
    // standing seams: thin ridges straight down each slope (perpendicular to the eave), clipped to the plane
    curC = COL.seam;
    const sp = 0.95, ht = 0.03;
    const seamsOn = (ea, eb, ux, uz, nrmx, nrmz) => {   // eave from ea to eb, slope rises along -(nrmx, nrmz)
      const L = Math.hypot(eb[0] - ea[0], eb[2] - ea[2]);
      for (let u = sp / 2; u < L; u += sp) {
        const px = ea[0] + ux * u, pz = ea[2] + uz * u;
        // run up the slope until the hip lines: distance to the nearer end bounds it, and the ridge
        const run = Math.min(h, u, L - u);
        if (run < 0.15) continue;
        const qx = px - nrmx * run, qz = pz - nrmz * run;
        const a = [px, E + 0.005, pz], b = [qx, E + run * s + 0.005, qz];
        quad(TR, [a[0], a[1] + ht, a[2]], [b[0], b[1] + ht, b[2]], [b[0] + ux * 0.07, b[1] + ht, b[2] + uz * 0.07], [a[0] + ux * 0.07, a[1] + ht, a[2] + uz * 0.07], [nrmx * s, 1, nrmz * s]);
      }
    };
    seamsOn(c.sw, c.se, 1, 0, 0, 1); seamsOn(c.ne, c.nw, -1, 0, 0, -1);
    seamsOn(c.se, c.ne, 0, -1, 1, 0); seamsOn(c.nw, c.sw, 0, 1, -1, 0);
    // ridge and hip cap rolls
    curC = COL.white;
    beam(TR, [r0[0], R + 0.05, r0[2]], [r1[0], R + 0.05, r1[2]], 0.22, 0.12);
    for (const [p, r] of [[c.nw, r0], [c.sw, alongX ? r0 : r1], [c.ne, alongX ? r1 : r0], [c.se, r1]]) beam(TR, [p[0], E + 0.06, p[2]], [r[0], R + 0.06, r[2]], 0.16, 0.1);
    curC = null;
  }
  const flatRoof = (R, E) => {
    curC = COL.membrane; add(TR, kit.extrude(kit.offset(R, -0.1), E - 0.05, E + 0.05));
    curC = COL.white; add(TR, kit.extrude(kit.offset(R, 0.55), E + 0.05, E + 0.45, [kit.offset(R, 0.15)]));
    curC = null;
  };
  // small wall-mounted globe light
  const wallGlobe = (fr, u, y) => { const p = fr.P(u, y, 0.32); add(LG, new T.SphereGeometry(0.17, 8, 6).translate(p[0], p[1], p[2])); kit.lamp(p[0], p[1], p[2], 0.3, 14); 
    // its bracket, seen under the ball: a plate on the wall, an arm rising from its foot, the cup the ball sits in
    const b = fr.P(u, 0, 0.02), hx = 0.07 * Math.abs(fr.u[0]) + 0.02 * Math.abs(fr.n[0]), hz = 0.07 * Math.abs(fr.u[2]) + 0.02 * Math.abs(fr.n[2]);
    box(TR, b[0] - hx, b[0] + hx, y - 0.62, y - 0.1, b[2] - hz, b[2] + hz, COL.black);
    rod(TR, fr.P(u, y - 0.52, 0.03), fr.P(u, y - 0.3, 0.32), 0.03, COL.black); rod(TR, fr.P(u, y - 0.32, 0.32), fr.P(u, y - 0.12, 0.32), 0.075, COL.black, 8);
  };
  const spread = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n);

  // ---------------------------------------------------------------- blocks (world metres)
  const NR = [414.0, 235.6, 491.3, 266.0], NRE = 11.0;        // north range: MAC gym (east) and multipurpose rooms
  const GY = [458.0, 266.0, 491.3, 327.5], GYE = 11.6;        // the three-court gym with the running track
  const NA = [405.5, 296.6, 439.4, 320.0], NAE = 10.0;        // natatorium (the leisure pool)
  const C1 = [414.0, 266.0, 457.75, 296.6], C2 = [439.4, 296.6, 457.75, 321.3], CE = 10.0;   // core (flat roofs)
  const WB = [399.4, 276.6, 414.0, 296.6], WBE = 4.6;         // low west wing (locker rooms)

  // north range: north, east, west faces (south face shows above the core's flat roof)
  {
    const [x0, z0, x1, z1] = NR, L = x1 - x0, D = z1 - z0;
    const fN = frame(x1, z0, 0, -1), pN = spread(0, L, 14);
    const hN = wingFace(fN, L, NRE, pN, { up: [5.8, 8.7], low: [1.4, 3.3], cap: 9.0, string: 4.3 });
    void hN;
    const fE = frame(x1, z1, 1, 0); wingFace(fE, D, NRE, spread(0, D, 5), { up: [5.8, 8.7], low: [1.4, 3.3], cap: 9.0, string: 4.3, lowIf: i => i !== 2 });
    // the east doors (a service entrance from the lot): glass pair in the middle bay under a white canopy
    { const uc = D / 2; fbox(TR, fE, uc - 1.05, uc + 1.05, 0, 2.65, 0, 0.05, '#3a3d40'); fq(GL, fE, uc - 0.95, uc + 0.95, 0.02, 2.55, 0.055, '#ffffff'); fbox(TR, fE, uc - 0.03, uc + 0.03, 0.02, 2.55, 0.05, 0.09, '#3a3d40'); fbox(TR, fE, uc - 1.6, uc + 1.6, 2.7, 2.95, 0, 1.6, COL.white); }
    const fW = frame(x0, z0, -1, 0); wingFace(fW, D, NRE, spread(0, D, 5), { up: [5.8, 8.7], low: [1.4, 3.3], cap: 9.0, string: 4.3 });
    const fS = frame(x0, z1, 0, 1); curC = COL.brick; wallH(BR, fS, 0, C1[2] - x0, CE - 0.3, NRE, []); curC = null;
    cornice([[x0, z0], [x1, z0], [x1, z1], [x0, z1]], NRE);
    hipRoof(x0, z0, x1, z1, NRE, 0.2);
  }
  // gym: east and south faces, and its west and north faces above the neighbouring roofs
  {
    const [x0, z0, x1, z1] = GY, L = x1 - x0, D = z1 - z0;
    const fE = frame(x1, z1, 1, 0), pE = spread(0, D, 11);
    wingFace(fE, D, GYE, pE, { up: [6.6, 9.5], low: [1.4, 3.2], cap: 9.85, string: 4.3, lowIf: i => i % 2 === 1 });
    for (let i = 1; i < pE.length - 1; i++) wallGlobe(fE, pE[i], 3.7);
    const fS = frame(x0, z1, 0, 1), pS = spread(0, L, 6);
    wingFace(fS, L, GYE, pS, { up: [6.6, 9.5], low: [1.4, 3.2], cap: 9.85, string: 4.3 });
    for (let i = 1; i < pS.length - 1; i++) wallGlobe(fS, pS[i], 3.7);
    curC = COL.brick;
    wallH(BR, frame(x0, z0, -1, 0), 0, C2[3] - z0, CE - 0.3, GYE, []);
    wallH(BR, frame(x1, z0, 0, -1), 0, L, NRE - 0.3, GYE, []);
    cornice([[x0, z0], [x1, z0], [x1, z1], [x0, z1]], GYE);
    hipRoof(x0, z0, x1, z1, GYE, 0.18);
  }
  // natatorium: south face with the louvred sunshades, west face, north face above the locker wing
  const SUN = [];
  {
    const [x0, z0, x1, z1] = NA, L = x1 - x0, D = z1 - z0;
    const fS = frame(x0, z1, 0, 1), pS = spread(0, L, 6);
    wingFace(fS, L, NAE, pS, { up: [5.0, 7.75], low: [1.35, 2.95], cap: 7.95, string: 4.0 });
    for (let i = 1; i < pS.length - 1; i++) wallGlobe(fS, pS[i], 3.4);
    SUN.push([fS, L, pS]);
    const fW = frame(x0, z0, -1, 0), pW = spread(0, D, 4);
    wingFace(fW, D, NAE, pW, { up: [5.0, 7.75], low: [1.35, 2.95], cap: 7.95, string: 4.0 });
    for (let i = 1; i < pW.length - 1; i++) wallGlobe(fW, pW[i], 3.4);
    const fN = frame(C1[0], z0, 0, -1);
    curC = COL.brick; wallH(BR, fN, 0, C1[0] - x0, WBE, NAE, [{ u0: 2.9, u1: 5.1, y0: 5.8, y1: 8.4 }], 0.24); curC = null;
    mullions(fN, { u0: 2.9, u1: 5.1, y0: 5.8, y1: 8.4 }, 2, 3, 0.24);
    cornice([[x0, z0], [x1, z0], [x1, z1], [x0, z1]], NAE);
    hipRoof(x0, z0, x1, z1, NAE, 0.2);
  }
  // the sunshades: white louvre canopies on tapered steel outriggers, a tie rod to the wall above each
  for (const [fr, L, pil] of SUN) {
    const y = 8.3, out = 1.55;
    curC = COL.white;
    for (const u of pil) {
      if (u < 0.3 || u > L - 0.3) continue;
      fbox(TR, fr, u - 0.05, u + 0.05, y - 0.32, y, 0.26, out);             // outrigger arm
      fbox(TR, fr, u - 0.06, u + 0.06, 7.95 + 0.42, y, 0.2, 0.34);           // post off the pilaster cap
      rod(TR, fr.P(u, y, out - 0.05), fr.P(u, y + 1.25, 0.05), 0.022, COL.white);
    }
    fbox(TR, fr, 0.4, L - 0.4, y - 0.2, y - 0.05, out - 0.06, out + 0.02);   // front edge channel
    fbox(TR, fr, 0.4, L - 0.4, y - 0.2, y - 0.05, 0.28, 0.34);
    for (let k = 0; k < 8; k++) {                                             // blades
      const d = 0.4 + k * 0.155;
      const c = fr.P(L / 2, y - 0.1, d), g = new T.BoxGeometry(L - 0.9, 0.03, 0.17); g.rotateX(0.5); g.rotateY(fr.ry); g.translate(c[0], c[1], c[2]); add(TR, g);
    }
    curC = null;
  }
  // core: flat roofs between the wings, its west face (and above the low west wing)
  {
    curC = COL.brick;
    const f = frame(C1[0], C1[1], -1, 0);
    wingFace(f, 276.6 - C1[1], CE, [0, 276.6 - C1[1]], { up: [5.8, 8.4], cap: 8.7, string: 4.3 });
    wingFace(frame(C1[0], 276.6, -1, 0), 296.6 - 276.6, CE, spread(0, 20, 3), { up: [5.8, 8.4], cap: 8.7, y0: WBE });
    cornice([[C1[0], C1[1]], [C1[2], C1[1]], [C1[2], C1[3]], [C1[0], C1[3]]], CE);
    hipRoof(C1[0], C1[1], C1[2], C1[3], CE, 0.2);
    hipRoof(C2[0], C2[1] + 0.7, C2[2], C2[3], CE, 0.2);
    void flatRoof;
  }
  // the low west wing: brick, small windows, a deep white fascia (c2)
  {
    const [x0, z0, x1, z1] = WB;
    wingFace(frame(x0, z0, -1, 0), z1 - z0, WBE, spread(0, z1 - z0, 4), { low: [1.5, 3.0], cap: 3.2, win: 1.6 });
    wingFace(frame(x1, z0, 0, -1), x1 - x0, WBE, spread(0, x1 - x0, 3), { low: [1.5, 3.0], cap: 3.2, win: 1.6 });
    wingFace(frame(x0, z1, 0, 1), NA[0] - x0, WBE, [0, NA[0] - x0], { cap: 3.2 });
    curC = COL.white; add(TR, kit.extrude(kit.offset([[x0, z0], [x1, z0], [x1, z1], [x0, z1]], 0.35), WBE - 0.8, WBE + 0.25, [kit.offset([[x0, z0], [x1, z0], [x1, z1], [x0, z1]], -0.05)]));
    curC = COL.membrane; add(TR, kit.extrude([[x0, z0], [x1, z0], [x1, z1], [x0, z1]], WBE - 0.1, WBE));
    curC = null;
  }

  // ---------------------------------------------------------------- the rotunda
  const RE = 12.6;                       // top of the brick frieze (white cornice above)
  const oct = (a) => Array.from({ length: 8 }, (_, i) => { const t = Math.PI / 2 + Math.PI / 8 + i * Math.PI / 4; return [RC[0] + Math.cos(t) * a / Math.cos(Math.PI / 8), RC[1] + Math.sin(t) * a / Math.cos(Math.PI / 8)]; });
  // facets: i 0 S (normal +z) ... going round: i -> normal angle PI/2 + i*PI/4 (z south, so +PI/2 is +z)
  const OV = oct(RA);                     // vertex k sits between facet k-1 and facet k (see below)
  const facets = [];
  for (let i = 0; i < 8; i++) {
    const t = Math.PI / 2 + i * Math.PI / 4, nx = Math.cos(t), nz = Math.sin(t);
    const half = RA * Math.tan(Math.PI / 8);
    // left end seen from outside: centre - u * half, with u = (nz, -nx)
    const cx = RC[0] + nx * RA, cz = RC[1] + nz * RA;
    facets.push({ i, nx, nz, fr: frame(cx - nz * half, cz + nx * half, nx, nz), L: 2 * half });
  }
  void OV;
  // facet index: 0 S, 1 SW (normal (-.7,.7)), 2 W, 3 NW, 4 N, 5 NE, 6 E, 7 SE
  const WIN = new Set([0, 1, 2, 7]);
  // window ids that the facade shader lights early and warm after dark (so the rotunda glows like a lantern)
  const LIT = [0.0146897, 0.0150907, 0.0172967, 0, 0, 0, 0, 0.02592, 0, 0.0299308, 0.0309335, 0, 0, 0, 0, 0.0335406];   // (small ids: the shader's hashes stay exact in float32)
  const PIER = 1.25;                      // brick pier width at each end of a facet
  for (const F of facets) {
    const { fr, L, i } = F;
    const holes = [];
    const glazed = WIN.has(i);
    const DU0 = F.L / 2 - (DOOR.x1 - DOOR.x0) / 2, DU1 = F.L / 2 + (DOOR.x1 - DOOR.x0) / 2;
    if (glazed) {
      holes.push({ u0: PIER + 0.25, u1: L - PIER - 0.25, y0: 4.3, y1: 11.05, D: 0.3, k: 'tall', win: { id: LIT[i], wb: 5.35, wt: 11.05 } });
      if (i !== 0) holes.push({ u0: PIER, u1: L - PIER, y0: 0.55, y1: 3.95, D: 0.35, k: 'base', win: { id: LIT[i + 8], wb: 0.55, wt: 3.95 } });
      else holes.push({ u0: DU0, u1: DU1, y0: 0, y1: 3.6, D: RC[1] + RA - DOOR.z, glass: false, k: 'door' });
    }
    curC = COL.brick;
    wallH(BR, fr, 0, L, 0, RE, holes, 0.3, ST);
    curC = COL.stone;
    if (glazed) {
      const tall = holes[0], tw = { u0: tall.u0, u1: tall.u1, y0: 5.35, y1: tall.y1, D: 0.3 };
      // cast-stone frame round the tall window, a white spandrel band below it, mullions 3 x 7
      fbox(ST, fr, tall.u0 - 0.3, tall.u0, tall.y0, tall.y1 + 0.35, -0.02, 0.1);
      fbox(ST, fr, tall.u1, tall.u1 + 0.3, tall.y0, tall.y1 + 0.35, -0.02, 0.1);
      fbox(ST, fr, tall.u0 - 0.3, tall.u1 + 0.3, tall.y1, tall.y1 + 0.35, -0.02, 0.12);
      fbox(TR, fr, tall.u0, tall.u1, tall.y0, tw.y0, -0.29, -0.06, COL.white);
      fbox(TR, fr, tall.u0, tall.u1, tw.y0 - 0.42, tw.y0 - 0.34, -0.06, -0.03, '#d9dcd8');
      mullions(fr, tw, 3, 7, 0.3, 0.09);
      if (i !== 0) { mullions(fr, holes[1], 4, 2, 0.35, 0.08); fbox(TR, fr, holes[1].u0, holes[1].u1, 3.95, 4.3, -0.02, 0.06, COL.white); fbox(ST, fr, PIER, L - PIER, 0, 0.55, -0.02, 0.07); }
    }
    // corner piers: tall cast-stone bases, brick shafts proud of the facet, stone caps under the frieze
    for (const [a, b] of [[0, PIER], [L - PIER, L]]) {
      fbox(ST, fr, a, b, 0, 2.45, 0, 0.2);
      fbox(ST, fr, a - 0.02, b + 0.02, 2.45, 2.62, 0, 0.25);
      curC = COL.brick; fbox(BR, fr, a, b, 2.62, 11.05, 0, 0.14); curC = COL.stone;
    }
    // lintel band, the frieze with a key block over each pier, and a stone course under the cornice
    fbox(ST, fr, -0.02, L + 0.02, 11.05, 11.4, 0, 0.16);
    for (const u of [PIER / 2, L - PIER / 2]) fbox(ST, fr, u - 0.32, u + 0.32, 11.4, 12.35, 0, 0.08);
    fbox(ST, fr, -0.02, L + 0.02, 12.35, RE, 0, 0.12);
  }
  // the entrance recess (south facet): reveal walls, soffit, a pair of glass doors between sidelights, a flat white band
  {
    const F = facets[0], fr = F.fr, u0 = F.L / 2 - (DOOR.x1 - DOOR.x0) / 2, u1 = F.L / 2 + (DOOR.x1 - DOOR.x0) / 2, dep = RC[1] + RA - DOOR.z;
    // (the opening and its stone reveals are a hole in the facet above); the flat white band over the doors
    curC = COL.white;
    fbox(TR, fr, PIER - 0.02, F.L - PIER + 0.02, 3.6, 4.3, -0.02, 0.1);
    // storefront: sidelights and the door pair (dark bronze frames), pull handles
    const sl = 1.05, dd = -dep;
    { const c = fr.P((u0 + u1) / 2, 0, dd); curWin = { id: 0.0042615, cx: c[0], cz: c[2], wb: 0.02, wt: 3.55, hw: (u1 - u0) / 2 }; }
    fq(GL, fr, u0 + 0.05, u1 - 0.05, 0.02, 3.55, dd, '#ffffff'); curWin = null;
    curC = '#3a3d40';
    for (const u of [u0 + 0.02, u0 + sl, u1 - sl, u1 - 0.02, (u0 + u1) / 2]) fbox(TR, fr, u - 0.05, u + 0.05, 0, 3.6, dd, dd + 0.12);
    for (const [a, b] of [[2.55, 2.66], [3.48, 3.6]]) fbox(TR, fr, u0, u1, a, b, dd, dd + 0.12); fbox(TR, fr, u0, u1, 0, 0.1, dd, dd + 0.12);
    curC = '#c9ccce';
    for (const u of [(u0 + u1) / 2 - 0.22, (u0 + u1) / 2 + 0.22]) fbox(TR, fr, u - 0.02, u + 0.02, 0.85, 1.75, dd + 0.12, dd + 0.18);
    curC = COL.conc; quad(ST, fr.P(u0, 0.03), fr.P(u1, 0.03), fr.P(u1, 0.03, -dep), fr.P(u0, 0.03, -dep), [0, 1, 0]);
    curC = null;
  }
  // rotunda cornice and the two-tier roof up to a small flat top
  {
    const ring = (a) => oct(a);
    curC = COL.white; add(TR, kit.extrude(ring(RA + 0.62), RE, RE + 0.85));
    curC = COL.stone; add(ST, kit.extrude(ring(RA + 0.08), RE - 0.1, RE));
    const tier = (a0, y0, a1, y1, hex) => {
      const A = ring(a0), B = ring(a1);
      for (let k = 0; k < 8; k++) {
        const j = (k + 1) % 8, mx = (A[k][0] + A[j][0]) / 2 - RC[0], mz = (A[k][1] + A[j][1]) / 2 - RC[1];
        quad(TR, [A[k][0], y0, A[k][1]], [A[j][0], y0, A[j][1]], [B[j][0], y1, B[j][1]], [B[k][0], y1, B[k][1]], [mx, Math.hypot(mx, mz) * (a0 - a1) / Math.max(0.1, y1 - y0) * 0.5, mz], hex);
        // standing seams on the facet
        const n = Math.round((Math.hypot(A[j][0] - A[k][0], A[j][1] - A[k][1])) / 0.85);
        for (let s = 1; s < n; s++) {
          const f = s / n, p = [A[k][0] + (A[j][0] - A[k][0]) * f, y0 + 0.01, A[k][1] + (A[j][1] - A[k][1]) * f], q = [B[k][0] + (B[j][0] - B[k][0]) * f, y1 + 0.01, B[k][1] + (B[j][1] - B[k][1]) * f];
          const t2 = [(A[j][0] - A[k][0]) * 0.07 / 7.5, 0, (A[j][1] - A[k][1]) * 0.07 / 7.5];
          quad(TR, [p[0], p[1] + 0.03, p[2]], [q[0], q[1] + 0.03, q[2]], [q[0] + t2[0], q[1] + 0.03, q[2] + t2[2]], [p[0] + t2[0], p[1] + 0.03, p[2] + t2[2]], [mx, 1.5, mz], COL.seam);
        }
        beam(TR, [A[k][0], y0 + 0.04, A[k][1]], [B[k][0], y1 + 0.04, B[k][1]], 0.16, 0.1, COL.white);   // hip rolls
      }
    };
    tier(RA + 0.62, RE + 0.85, 5.4, 15.0, COL.roof);
    curC = COL.white; add(TR, kit.extrude(ring(5.45), 15.0, 15.45));
    tier(5.45, 15.45, 1.7, 16.35, COL.roof);
    curC = COL.white; add(TR, kit.extrude(ring(1.75), 16.35, 16.55));
    curC = null;
  }

  // ---------------------------------------------------------------- the plaza on Gregory Drive
  // paving (a grid: the renderer bends every vertex to the ground), planters, globe lamps, the monument sign
  const SITE = [];
  {
    curC = '#d4cfc4';
    for (let x = 437.0; x < 462.0; x += 2.5) for (let z = 333.9; z < 340.4; z += 2.15) {
      const x1 = Math.min(x + 2.5, 462.0), z1 = Math.min(z + 2.15, 340.4);
      quad(ST, [x, GROUND.over, z], [x1, GROUND.over, z], [x1, GROUND.over, z1], [x, GROUND.over, z1], [0, 1, 0], ((Math.floor(x / 2.5) + Math.floor(z / 2.15)) % 2) ? '#d6d1c6' : '#cdc7bb');
    }
    // raised cast-stone planters with shrubs (abB: two long ones on the plaza)
    for (const [x0, x1, z0, z1] of [[438.2, 443.4, 336.6, 339.2], [454.4, 460.4, 336.6, 339.2]]) {
      curC = COL.stone; add(ST, kit.extrude([[x0, z0], [x1, z0], [x1, z1], [x0, z1]], 0, 0.55, [[[x0 + 0.25, z0 + 0.25], [x1 - 0.25, z0 + 0.25], [x1 - 0.25, z1 - 0.25], [x0 + 0.25, z1 - 0.25]]]));
      curC = COL.soil; add(ST, kit.extrude([[x0 + 0.25, z0 + 0.25], [x1 - 0.25, z0 + 0.25], [x1 - 0.25, z1 - 0.25], [x0 + 0.25, z1 - 0.25]], 0, 0.45));
      kit.collideBox((x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0, 0, 0.55);
      for (let x = x0 + 0.8; x < x1 - 0.5; x += 1.1) kit.shrub(x, 0.45, (z0 + z1) / 2 + (Math.sin(x * 3) * 0.25), 0.75, 0.95, [0.85, 0.95, 0.85]);
      kit.tree((x0 + x1) / 2, 0.45, (z0 + z1) / 2, 4.2, 'orn');
    }
    // globe-top lamp posts: black fluted posts, a white globe
    const lamp = (x, z, h = 4.1) => {
      curC = COL.black;
      add(TR, kit.cyl(0.16, 0.2, 0.55, x, 0, z, 10)); add(TR, kit.cyl(0.07, 0.09, h - 0.55, x, 0.55, z, 8)); add(TR, kit.cyl(0.13, 0.08, 0.22, x, h - 0.05, z, 10));
      add(LG, new T.SphereGeometry(0.3, 10, 7).translate(x, h + 0.42, z));
      kit.collideCircle(x, z, 0.22, h); kit.lamp(x, h + 0.42, z, 0.5, 60);
      SITE.push([x, h + 0.42, z]);
    };
    lamp(436.4, 339.6); lamp(461.6, 339.6); lamp(431.0, 339.6); lamp(467.5, 339.6);
    curC = null;
  }
  // monument sign: black two-post sign; blue band with "UNIVERSITY OF ILLINOIS" between orange block marks, the name in
  // white serif capitals and the street address (sign.jpg)
  const SIGNQ = [];
  {
    const sx = 442.3, sz = 336.15, ry = -0.32, W2 = 2.5, y0 = 0.42, y1 = 1.82;
    const fr = frame(sx - Math.cos(ry) * W2 / 2, sz + Math.sin(ry) * W2 / 2, Math.sin(ry), Math.cos(ry));
    curC = COL.black;
    for (const u of [0.0, W2 - 0.12]) fbox(TR, fr, u, u + 0.12, 0, y1 + 0.06, -0.09, 0.09);
    fbox(TR, fr, 0.12, W2 - 0.12, y0, y1, -0.06, 0.06);
    fbox(TR, fr, -0.02, W2 + 0.02, y1, y1 + 0.06, -0.1, 0.1);
    SIGNQ.push([fr.P(0.14, y0 + 0.02, 0.065), fr.P(W2 - 0.14, y0 + 0.02, 0.065), fr.P(W2 - 0.14, y1 - 0.02, 0.065), fr.P(0.14, y1 - 0.02, 0.065)]);
    const back = fr.P(W2 / 2, 0, 0); kit.collideBox(back[0], back[2], W2, 0.25, -ry, y1); kit.signLight(back[0], back[2], Math.sin(ry), Math.cos(ry));
    curC = null;
  }

  // ---------------------------------------------------------------- the sun deck (SW): pale deck, wavy fence, piers with globes
  {
    const ZF = 330.4, XW = 405.0, XE = 437.6;
    curC = '#d7d3ca';
    for (let x = NA[0]; x < 439.4; x += 3.4) for (let z = NA[3]; z < ZF; z += 3.5) {
      const x1 = Math.min(x + 3.4, 439.4), z1 = Math.min(z + 3.5, ZF);
      quad(ST, [x, 0.06, z], [x1, 0.06, z], [x1, 0.06, z1], [x, 0.06, z1], [0, 1, 0]);
    }
    const piers = [[XW, NA[3] + 0.5], [XW, (NA[3] + ZF) / 2], ...spread(XW, XE, 6).map(x => [x, ZF]), [439.6, 329.0]];
    for (const [x, z] of piers) {
      curC = COL.stone; box(ST, x - 0.42, x + 0.42, 0, 0.5, z - 0.42, z + 0.42);
      curC = COL.brick; box(BR, x - 0.38, x + 0.38, 0.5, 1.95, z - 0.38, z + 0.38);
      curC = COL.stone; box(ST, x - 0.46, x + 0.46, 1.95, 2.13, z - 0.46, z + 0.46); box(ST, x - 0.2, x + 0.2, 2.13, 2.3, z - 0.2, z + 0.2);
      add(LG, new T.SphereGeometry(0.3, 10, 7).translate(x, 2.58, z));
      kit.collideBox(x, z, 0.9, 0.9, 0, 2.3);
      SITE.push([x, 2.58, z]);
    }
    // fence panels between piers: a stone curb, rails, posts and wavy pickets
    const fence = (ax, az, bx, bz) => {
      const L = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / L, uz = (bz - az) / L;
      const s = 0.45, e = L - 0.45; if (e - s < 0.3) return;
      const P = (u, y, w = 0) => [ax + ux * u - uz * w, y, az + uz * u + ux * w];
      curC = COL.stone; beam(ST, P(s, 0.15), P(e, 0.15), 0.32, 0.3);
      curC = COL.fence;
      for (const y of [0.42, 1.62, 1.78]) beam(TR, P(s, y), P(e, y), 0.05, 0.05);
      const n = Math.max(1, Math.round((e - s) / 2.4));
      for (let k = 1; k < n; k++) beam(TR, P(s + (e - s) * k / n, 0.3), P(s + (e - s) * k / n, 1.82), 0.07, 0.07);
      // wavy pickets: flat ribbons weaving side to side (seen from both sides)
      const np = Math.round((e - s) / 0.2), seg = 2;
      for (let k = 0; k < np; k++) {
        const u = s + (k + 0.5) * (e - s) / np, ph = (k % 2) * Math.PI;
        for (let j = 0; j < seg; j++) {
          const ya = 0.45 + 1.15 * j / seg, yb = 0.45 + 1.15 * (j + 1) / seg;
          const wa = Math.sin(ph + j / seg * Math.PI * 2) * 0.045, wb = Math.sin(ph + (j + 1) / seg * Math.PI * 2) * 0.045;
          const ua = u + wa, ub = u + wb, hw = 0.022;
          const a = P(ua - hw, ya), b = P(ua + hw, ya), c = P(ub + hw, yb), d = P(ub - hw, yb);
          quad(TR, a, b, c, d, [-uz, 0, ux]); quad(TR, a, b, c, d, [uz, 0, -ux]);
        }
      }
      const [cx, cz] = [(ax + bx) / 2, (az + bz) / 2];
      kit.collideBox(cx, cz, L, 0.3, Math.atan2(bz - az, bx - ax), 1.8);
      curC = null;
    };
    for (let i = 0; i < piers.length - 1; i++) fence(piers[i][0], piers[i][1], piers[i + 1][0], piers[i + 1][1]);
    // a few loungers and two umbrellas on the deck
    for (const [x, z] of [[409.5, 325.4], [412.3, 325.4], [418.6, 326.0], [421.4, 326.0], [429.8, 325.2], [432.6, 325.2]]) {
      curC = COL.white; box(TR, x - 0.33, x + 0.33, 0.25, 0.36, z - 0.95, z + 0.95);
      beam(TR, [x, 0.36, z - 0.95], [x, 0.85, z - 1.35], 0.66, 0.08);
      for (const dz of [-0.85, 0.85]) box(TR, x - 0.3, x + 0.3, 0, 0.25, z + dz - 0.03, z + dz + 0.03);
      kit.collideBox(x, z, 0.7, 2.4, 0, 0.6);
    }
    for (const [x, z] of [[415.5, 326.2], [426.0, 325.8]]) {
      curC = COL.white; add(TR, kit.cyl(0.04, 0.04, 2.6, x, 0, z, 6));
      curC = '#13294b'; add(TR, kit.canopy(1.6, 0.55, x, 2.27, z));
      kit.collideCircle(x, z, 0.15, 2.6);
    }
    curC = null;
  }

  // ---------------------------------------------------------------- collision: let people step into the entrance recess
  // (the footprint's south facet gets a notch the depth of the recess, as eceb.js does for its portal)
  {
    const fp = kit.footprint('w137918168');
    const R = fp && fp.parts && fp.parts.length ? fp.parts[0].outer : fp ? fp.outer : null;
    if (R && R.length > 4) {
      let ia = -1, best = 1e9;
      for (let i = 0; i < R.length; i++) { const j = (i + 1) % R.length, [ax, az] = R[i], [bx, bz] = R[j]; const mz = (az + bz) / 2, mx = (ax + bx) / 2; const d = Math.abs(mz - 333.9) + Math.abs(mx - RC[0]) * 0.2 + Math.abs(az - bz) * 3; if (d < best) { best = d; ia = i; } }
      if (ia >= 0 && best < 3) {
        const a = R[ia], b = R[(ia + 1) % R.length], zf = (a[1] + b[1]) / 2, east = b[0] > a[0];
        const pts = east ? [[DOOR.x0, zf], [DOOR.x0, DOOR.z], [DOOR.x1, DOOR.z], [DOOR.x1, zf]] : [[DOOR.x1, zf], [DOOR.x1, DOOR.z], [DOOR.x0, DOOR.z], [DOOR.x0, zf]];
        R.splice(ia + 1, 0, ...pts);
      }
    }
  }

  // ---------------------------------------------------------------- materials and meshes
  const brick = kit.material({ color: '#ffffff', kind: 0, vertexColors: true, top: '#f0ece6', y0: 2, y1: 13 });
  const stone = kit.material({ color: '#ffffff', kind: 1, vertexColors: true, rough: 0.85 });
  const trim = kit.material({ color: '#ffffff', kind: 5, vertexColors: true, rough: 0.42, metal: 0.25 });
  const glass = kit.material({ color: '#1b2630', kind: 4 });
  const fin = (M) => {
    const out = M.g.slice();
    if (M.t.length) {
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(M.t, 3)); g.setAttribute('color', new T.Float32BufferAttribute(M.c, 3)); g.computeVertexNormals();
      out.push(g);
    }
    for (const g of out) if (!g.attributes.normal) g.computeVertexNormals();
    return out;
  };
  const group = new T.Group();
  group.add(kit.merge(fin(BR), brick), kit.merge(fin(ST), stone), kit.merge(fin(TR), trim));
  const gm = kit.merge(fin(GL).map(g => { g.deleteAttribute && g.deleteAttribute('color'); return g; }), glass); gm.castShadow = false; group.add(gm);
  // (merge keeps only the standard attributes: put the per-window ids back; GL is one geometry, so vertex order holds)
  if (GL.w.length && gm.geometry.attributes.position.count * 3 === GL.w.length) { gm.geometry.setAttribute('aWin', new T.Float32BufferAttribute(GL.w, 3)); gm.geometry.setAttribute('aRoom', new T.Float32BufferAttribute(GL.r, 4)); }
  // the globe lights: white glass, glowing after dark
  const globeMat = fogify(new T.MeshStandardMaterial({ color: '#f4f2ec', roughness: 0.35, metalness: 0, emissive: new T.Color('#ffe7c2'), emissiveIntensity: 0.05 }));
  const globes = kit.merge(fin(LG).map(g => { g.deleteAttribute('color'); return g; }), globeMat, { shadow: false }); group.add(globes);
  // the sign face (canvas)
  let signMat = null;
  if (typeof document !== 'undefined' && SIGNQ.length) {
    const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 572;
    const g = cv.getContext('2d');
    g.fillStyle = '#111214'; g.fillRect(0, 0, 1024, 572);
    g.fillStyle = '#1d3f8f'; g.fillRect(0, 0, 1024, 118);
    const blockI = (x, y, s) => { g.fillStyle = '#ff5f05'; g.fillRect(x, y, s, s * 0.24); g.fillRect(x, y + s * 0.76, s, s * 0.24); g.fillRect(x + s * 0.32, y, s * 0.36, s); };
    blockI(52, 24, 70); blockI(1024 - 122, 24, 70);
    g.fillStyle = '#ffffff'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = '600 54px Georgia, "Times New Roman", serif'; g.fillText('UNIVERSITY OF ILLINOIS', 512, 62);
    g.font = '500 70px Georgia, "Times New Roman", serif'; g.fillText('CAMPUS RECREATION', 512, 232); g.fillText('CENTER EAST', 512, 318);
    g.font = '400 40px Georgia, "Times New Roman", serif'; g.fillText('1102 W. Gregory Drive', 512, 450);
    const tex = new T.CanvasTexture(cv); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 8;
    signMat = fogify(new T.MeshStandardMaterial({ map: tex, roughness: 0.5, metalness: 0, emissiveMap: tex, emissive: new T.Color('#ffffff'), emissiveIntensity: 0.0 }));
    const pos = [], uv = [];
    for (const [a, b, c, d] of SIGNQ) { pos.push(...a, ...b, ...c, ...a, ...c, ...d); uv.push(0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1); }
    const sg = new T.BufferGeometry(); sg.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); sg.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); sg.computeVertexNormals();
    const sm = new T.Mesh(sg, signMat); sm.receiveShadow = true; group.add(sm);
  }
  const update = () => {
    const n = U.uNight ? U.uNight.value : 0;
    globeMat.emissiveIntensity = 0.05 + 2.6 * n;
    if (signMat) signMat.emissiveIntensity = 0.35 * n;
  };
  return { object: group, update, interact: [{ x: 442.3, z: 337.2, r: 2.4, label: 'Campus Recreation Center East', id: 'crce-sign' }] };
}
