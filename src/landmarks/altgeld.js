// Altgeld Hall (1897, Nathan Ricker & James White; Richardsonian Romanesque) with its bell tower, home of the
// 15-bell Altgeld Chimes. Rough-faced, weathered brown sandstone with lighter tan voussoirs and belt courses,
// red clay-tile roofs, a slate-capped polygonal corner turret, and the 40 m tower at the north-east corner of the
// north entrance pavilion ("LAW BUILDING" over the arch). The later south wings are lighter tan stone.
// Massing follows OSM way 220347991; heights and details from ground-level photos (see report).
// Lettering, all as photographed (Wikimedia Commons DSC09097/DSC09098, UIHistories): "LAW BUILDING" carved in the belt
// course over the north arch, the gilt "MATHEMATICS" on the dark fanlight with the hanging lantern, the address "1409"
// on the jamb, and the bronze memorial plaque to John Peter Altgeld beside the arch. Doors that work inside: the north
// arch (Green St), the accessible entrance in the stair turret on the north-west courtyard corner, and the east doors
// up a flight of steps on the south wing (the Quad side), from the facility floor plans.
import { doorAt } from './door-kit.js';
import { fogify } from '../env.js';
import { raisedStrip } from '../surface.js';
const ID = 'w220347991';

export const meta = {
  name: 'Altgeld Hall',
  osm: [ID],
  flyover: { r: 72, h: 24, y: 15, a0: -2.95, center: [-100, -230] },
};

export function* build(kit) {
  const { THREE } = kit;
  const M = {
    stone: kit.material({ color: '#7f7366', top: '#5f564d', y0: 2, y1: 24, kind: 7 }),
    tan: kit.material({ color: '#a8947a', top: '#988670', y0: 0, y1: 18, kind: 7 }),
    tile: kit.material({ color: '#c45f3f', kind: 6, rough: 0.7 }),
    glass: kit.material({ color: '#27323a', kind: 4 }),
    sash: kit.material({ color: '#e6e1d6', kind: 2 }),   // white-painted window frames (see the photos)
    oak: kit.material({ color: '#6a4528', kind: 2, rough: 0.6 }),   // the varnished oak doors
  };
  const G = { stone: [], tan: [], tile: [], glass: [], sash: [], oak: [] };
  const UP = new THREE.Vector3(0, 1, 0);

  // ------------------------------------------------------------ helpers
  // A wall skin along a straight footprint edge. n = outward normal ([nx, nz]); the outer face sits on the line,
  // the skin is T thick inward, openings are real holes with dark glass set `gd` behind the face.
  // ops: { c (world x for N/S walls, z for E/W walls), w, y, h, type: 'rect'|'arch'|'circle', glass?: bool, gd?, sill?, lintel? }
  // ExtrudeGeometry puts the back lid first in group 0; drop it where it is hidden against the building
  function dropBack(g) {
    const gr = g.groups[0], cut = gr.count / 2, out = new THREE.BufferGeometry();
    for (const k of ['position', 'normal', 'uv']) {
      const a = g.attributes[k], s = a.itemSize, arr = a.array;
      out.setAttribute(k, new THREE.BufferAttribute(new Float32Array([...arr.subarray(0, gr.start * s), ...arr.subarray((gr.start + cut) * s)]), s));
    }
    return out;
  }
  function facade(p0, p1, n, y0, y1, ops = [], o = {}) {
    const mat = o.mat || 'stone', T = o.T ?? 0.45, gd0 = o.gd ?? 0.28;
    const nv = new THREE.Vector3(n[0], 0, n[1]);
    const dir = new THREE.Vector3().crossVectors(UP, nv);           // so that dir x up = n (right-handed)
    let A = new THREE.Vector3(p0[0], 0, p0[1]), B = new THREE.Vector3(p1[0], 0, p1[1]);
    if (B.clone().sub(A).dot(dir) < 0) [A, B] = [B, A];
    const L = B.clone().sub(A).dot(dir);
    const ax = Math.abs(n[0]) > 0.5 ? 'z' : 'x';
    const U = (c) => (c - A[ax]) * Math.sign(dir[ax]);
    const m4 = new THREE.Matrix4().makeBasis(dir, UP, nv).setPosition(A);
    const put = (g, list = mat) => { g.applyMatrix4(m4); G[list].push(g); return g; };
    const shape = new THREE.Shape();
    shape.moveTo(0, y0); shape.lineTo(L, y0); shape.lineTo(L, y1);
    if (o.gable) shape.lineTo(L / 2, o.gable);
    shape.lineTo(0, y1); shape.lineTo(0, y0);
    const rows = new Map();
    for (const op of ops) {
      const u = U(op.c), w = op.w, hw = w / 2, p = new THREE.Path(), gd = op.gd ?? gd0;
      if (op.type === 'circle') { p.absarc(u, op.y, hw, 0, Math.PI * 2, false); }
      else if (op.type === 'arch') {
        const ys = op.y + op.h - hw;
        p.moveTo(u - hw, op.y); p.lineTo(u + hw, op.y); p.lineTo(u + hw, ys); p.absarc(u, ys, hw, 0, Math.PI, false); p.lineTo(u - hw, op.y);
      } else { p.moveTo(u - hw, op.y); p.lineTo(u + hw, op.y); p.lineTo(u + hw, op.y + op.h); p.lineTo(u - hw, op.y + op.h); p.lineTo(u - hw, op.y); }
      shape.holes.push(p);
      const yb = op.type === 'circle' ? op.y - hw : op.y, yt = op.type === 'circle' ? op.y + hw : op.y + op.h;
      if (op.glass !== false) { const k = yb.toFixed(2) + '/' + gd; const r = rows.get(k) || { a: 1e9, b: -1e9, y0: yb, y1: yt, gd }; r.a = Math.min(r.a, u - hw); r.b = Math.max(r.b, u + hw); r.y1 = Math.max(r.y1, yt); rows.set(k, r); }
      // voussoir ring around arches (lighter stone), sill under windows
      if (op.ring && op.type === 'arch') {
        const ys = op.y + op.h - hw, R0 = hw, R1 = hw + op.ring, rs = new THREE.Shape();
        rs.absarc(u, ys, R1, 0, Math.PI, false); rs.lineTo(u - R0, ys); rs.absarc(u, ys, R0, Math.PI, 0, true); rs.lineTo(u + R1, ys);
        put(dropBack(new THREE.ExtrudeGeometry(rs, { depth: 0.1, bevelEnabled: false, curveSegments: o.seg ?? 6 })), 'tan');
      }
      if (op.ring && op.type === 'circle') {
        const rs = new THREE.Shape(); rs.absarc(u, op.y, hw + op.ring, 0, Math.PI * 2, false);
        const hp = new THREE.Path(); hp.absarc(u, op.y, hw, 0, Math.PI * 2, true); rs.holes.push(hp);
        put(dropBack(new THREE.ExtrudeGeometry(rs, { depth: 0.08, bevelEnabled: false, curveSegments: 10 })), 'tan');
      }
      if (op.sill) put(new THREE.BoxGeometry(w + 0.3, 0.16, 0.14).translate(u, op.y - 0.08, 0.07), 'tan');
      if (op.lintel) put(new THREE.BoxGeometry(w + 0.5, 0.34, 0.1).translate(u, op.y + op.h + 0.17, 0.05), 'tan');
      // white sash frame just in front of the glass: jambs, sill rail, a transom (at the springing line of arches)
      // and a centre bar on wide lights
      if (op.glass !== false && op.type !== 'circle' && w > 0.45) {
        const zf = -gd + 0.03, t = Math.min(0.09, w * 0.08), top = op.type === 'arch' ? op.y + op.h - hw : op.y + op.h;
        const bar = (cu, cy, bw, bh) => put(new THREE.PlaneGeometry(bw, bh).translate(cu, cy, zf), 'sash');
        bar(u - hw + t / 2, (op.y + top) / 2, t, top - op.y); bar(u + hw - t / 2, (op.y + top) / 2, t, top - op.y);
        bar(u, op.y + t / 2, w, t);
        if (op.type === 'arch') bar(u, top, w, t * 1.2); else { bar(u, top - t / 2, w, t); bar(u, op.y + op.h * 0.62, w, t * 0.8); }
        if (!op.mullion && w > 1.0) bar(u, (op.y + top) / 2, t * 0.7, top - op.y);
      }
      if (op.mullion) {   // paired lights: a colonette up to the springing line
        const ys = op.y + op.h - hw;
        put(new THREE.BoxGeometry(0.22, ys - op.y + 0.2, 0.22).translate(u, op.y + (ys - op.y + 0.2) / 2, -gd + 0.1), 'tan');
      }
    }
    let g = new THREE.ExtrudeGeometry(shape, { depth: T, bevelEnabled: false, curveSegments: o.seg ?? 6 });
    if (!o.keepBack) g = dropBack(g);
    g.translate(0, 0, -T); put(g);
    for (const r of rows.values()) put(new THREE.PlaneGeometry(r.b - r.a + 0.2, r.y1 - r.y0 + 0.1).translate((r.a + r.b) / 2, (r.y0 + r.y1) / 2, -r.gd), 'glass');
    // horizontal bands: [y, h, depth, mat], stopped at every opening they meet (as wide as it is at the band's foot)
    for (const b of o.bands || []) {
      const cut = [];
      for (const op of ops) {
        if (op.type === 'circle' || op.y >= b[0] + b[1] - 0.01 || op.y + op.h <= b[0] + 0.01) continue;
        const hw = op.w / 2, up = b[0] - (op.y + op.h - hw), g = op.type === 'arch' && up > 0 ? Math.sqrt(Math.max(0, hw * hw - up * up)) : hw;
        cut.push([U(op.c) - g, U(op.c) + g]);
      }
      let a = -b[2];
      for (const [g0, g1] of [...cut.sort((p, q) => p[0] - q[0]), [L + b[2], 1e9]]) {
        if (g0 - a > 0.02) put(new THREE.BoxGeometry(g0 - a, b[1], b[2]).translate((a + g0) / 2, b[0] + b[1] / 2, b[2] / 2), b[3] || 'tan');
        a = Math.max(a, g1);
      }
    }
    return { put, L, U };
  }
  // evenly spaced bay centres between a and b
  const bays = (a, b, n) => Array.from({ length: n }, (_, i) => a + (b - a) * (i + 0.5) / n);
  // standard storeys for a run of bays
  function storeys(cs, rows) { const out = []; for (const c of cs) for (const r of rows) out.push({ c, ...r }); return out; }

  // thin roof slab from a planar polygon of [x,y,z] points (counter-clockwise seen from above/outside)
  function slab(pts, th = 0.16, list = 'tile') {
    const P = pts.map(p => new THREE.Vector3(...p));
    const nrm = new THREE.Vector3().crossVectors(P[1].clone().sub(P[0]), P[2].clone().sub(P[0])).normalize();
    if (nrm.y < 0) { P.reverse(); nrm.negate(); }
    const Q = P.map(p => p.clone().addScaledVector(nrm, -th));
    const pos = [];
    const tri = (a, b, c) => pos.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
    for (let i = 1; i < P.length - 1; i++) { tri(P[0], P[i], P[i + 1]); tri(Q[0], Q[i + 1], Q[i]); }
    for (let i = 0; i < P.length; i++) { const j = (i + 1) % P.length; tri(P[i], Q[i], Q[j]); tri(P[i], Q[j], P[j]); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
    G[list].push(g);
  }
  // hipped roof over an axis-aligned rectangle; eave e at the wall line, overhang o, pitch p (deg), optional max rise
  function hip(x0, x1, z0, z1, e, p = 40, o = 0.7, maxRise = 99, list = 'tile') {
    const t = Math.tan(p * Math.PI / 180), ye = e - o * t;
    x0 -= o; x1 += o; z0 -= o; z1 += o;
    const W = x1 - x0, D = z1 - z0, hm = Math.min(W, D) / 2;
    const d = Math.min(hm, maxRise / t + o), yr = ye + d * t;
    const a = [x0 + d, z0 + d], b = [x1 - d, z0 + d], c = [x1 - d, z1 - d], f = [x0 + d, z1 - d];
    if (W >= D && d >= hm - 1e-3) { a[1] = b[1] = c[1] = f[1] = (z0 + z1) / 2; }
    if (D > W && d >= hm - 1e-3) { a[0] = b[0] = c[0] = f[0] = (x0 + x1) / 2; }
    const P = (q) => [q[0], yr, q[1]];
    slab([[x0, ye, z0], [x1, ye, z0], P(b), P(a)], 0.16, list);
    slab([[x1, ye, z1], [x0, ye, z1], P(f), P(c)], 0.16, list);
    slab([[x0, ye, z1], [x0, ye, z0], P(a), P(f)], 0.16, list);
    slab([[x1, ye, z0], [x1, ye, z1], P(c), P(b)], 0.16, list);
    if (d < hm - 1e-3) G[list].push(kit.box(b[0] - a[0], 0.1, f[1] - a[1], (a[0] + b[0]) / 2, yr - 0.1, (a[1] + f[1]) / 2));
  }

  // ------------------------------------------------------------ massing (from the OSM outline, metres)
  const fp = kit.footprint(ID);
  void fp; // the outline below is that footprint split into its wings
  const EA = 13.6;       // eave of the 1897 ranges
  const ED = 15.2;       // eave of the later south wing
  const EE = 12.2;       // eave of the small south-west wing
  const N = [0, -1], S = [0, 1], E = [1, 0], W = [-1, 0];

  // rows for the original ranges: basement, three storeys (top one arched), heavy water table + sill bands
  const rowsA = [
    { y: 0.35, h: 0.75, w: 0.9, type: 'rect' },
    { y: 1.9, h: 2.5, w: 1.1, type: 'rect', sill: 1 },
    { y: 5.6, h: 2.4, w: 1.1, type: 'rect', sill: 1 },
    { y: 9.2, h: 2.9, w: 1.15, type: 'arch', ring: 0.32 },
  ];
  const bandsA = [[1.35, 0.32, 0.14], [8.75, 0.22, 0.1], [12.95, 0.65, 0.42, 'stone'], [12.75, 0.22, 0.2]];
  const rowsD = [
    { y: 0.3, h: 0.7, w: 0.9, type: 'rect' },
    { y: 1.8, h: 2.7, w: 1.15, type: 'arch' },
    { y: 5.4, h: 2.3, w: 1.1, type: 'rect', sill: 1 },
    { y: 8.6, h: 2.3, w: 1.1, type: 'rect', sill: 1 },
    { y: 11.7, h: 2.1, w: 1.1, type: 'rect', sill: 1 },
  ];
  const bandsD = [[1.25, 0.3, 0.12], [4.95, 0.2, 0.1], [14.5, 0.7, 0.45]];

  // A: west range of the 1897 block (Wright St side)
  facade([-126.6, -240.25], [-113.2, -240.25], N, 0, EA, storeys(bays(-126.6, -113.6, 4), rowsA), { bands: bandsA });
  yield;
  facade([-126.6, -240.25], [-126.6, -225.1], W, 0, EA, storeys(bays(-240.25, -225.1, 5), rowsA), { bands: bandsA });
  facade([-126.6, -225.1], [-110.6, -225.1], S, 0, EA, storeys(bays(-126.6, -114.6, 4), rowsA), { bands: bandsA });
  // C: north-east block east of the tower
  facade([-86.35, -238.7], [-76.05, -238.7], N, 0, EA, storeys(bays(-86.0, -76.05, 3), rowsA), { bands: bandsA });
  facade([-76.05, -238.7], [-76.05, -225.4], E, 0, EA, storeys(bays(-238.7, -225.4, 4), rowsA), { bands: bandsA });
  facade([-81.55, -225.4], [-76.05, -225.4], S, 0, EA, storeys(bays(-81.55, -76.05, 1), rowsA), { bands: bandsA });
  // D: the big south wing (later additions, lighter tan stone, four storeys)
  const tanO = { mat: 'tan', bands: bandsD.map(b => [...b, 'tan']) };
  const eastZ = -200.9;
  const dEast = storeys(bays(-225.4, -188.3, 11), rowsD).filter(op => !(Math.abs(op.c - eastZ) < 1.2 && op.y < 5));
  dEast.push({ c: eastZ, y: 1.4, h: 3.1, w: 1.7, type: 'arch', ring: 0.3, glass: false });
  yield;
  facade([-81.55, -225.4], [-81.55, -188.3], E, 0, ED, dEast, tanO);
  facade([-110.4, -188.3], [-81.55, -188.3], S, 0, ED, storeys(bays(-110.4, -81.55, 9), rowsD), tanO);
  const secretZ = -206.0;
  const dWest = storeys(bays(-222.0, -199.55, 7), rowsD).filter(op => !(Math.abs(op.c - secretZ) < 1.8 && op.y < 1));
  dWest.push({ c: secretZ, y: 0, h: 2.05, w: 1.0, type: 'rect' });           // the basement door
  yield;
  facade([-110.4, -225.2], [-110.4, -199.55], W, 0, ED, dWest, tanO);
  facade([-110.4, -225.2], [-81.55, -225.2], N, EA - 1.5, ED, [], { mat: 'tan', bands: [[14.5, 0.7, 0.45, 'tan']] });
  // E: small south-west wing
  facade([-118.75, -188.1], [-110.4, -188.1], S, 0, EE, storeys(bays(-118.75, -110.4, 3), rowsA.slice(0, 3).concat([{ y: 8.9, h: 2.4, w: 1.1, type: 'arch', ring: 0.28 }])), { mat: 'tan', bands: [[1.3, 0.3, 0.12, 'tan'], [11.6, 0.6, 0.4, 'tan']] });
  facade([-118.75, -199.55], [-118.75, -188.1], W, 0, EE, storeys(bays(-199.55, -188.1, 4), rowsA.slice(0, 3)), { mat: 'tan', bands: [[1.3, 0.3, 0.12, 'tan'], [11.6, 0.6, 0.4, 'tan']] });
  facade([-118.75, -199.55], [-110.4, -199.55], N, 0, EE, storeys(bays(-118.75, -110.4, 3), rowsA.slice(0, 3)), { mat: 'tan', bands: [[1.3, 0.3, 0.12, 'tan'], [11.6, 0.6, 0.4, 'tan']] });
  // solid cores behind the skins (close the volumes; mostly hidden)
  G.stone.push(kit.box(16.4 - 0.6, EA, 15.15 - 0.6, -118.4, 0, -232.675));
  G.stone.push(kit.box(23.85, EA, 15.0, -98.28, 0, -232.7));
  G.stone.push(kit.box(10.3 - 0.6, EA, 13.3 - 0.6, -81.2, 0, -232.05));
  G.tan.push(kit.box(28.85 - 0.6, ED - 0.05, 36.9 - 0.6, -95.975, 0, -206.75));
  G.tan.push(kit.box(8.35 - 0.6, EE, 11.45 - 0.6, -114.575, 0, -193.825));

  // ------------------------------------------------------------ north entrance pavilion (gable, "LAW BUILDING")
  const gx0 = -107.6, gx1 = -95.0, gcx = (gx0 + gx1) / 2, GAP = 20.0;
  const gOps = [
    { c: -100.9, y: 0, h: 5.6, w: 2.7, type: 'arch', ring: 0.95, glass: false },   // entrance (doors and fanlight below)
    { c: -104.95, y: 2.9, h: 2.2, w: 1.1, type: 'arch', ring: 0.5 },          // the small arched window, the plaque under it
    { c: -97.4, y: 1.9, h: 2.2, w: 1.0, type: 'rect', gd: 0.2, sill: 1, lintel: 1 },
    { c: -97.45, y: 8.3, h: 3.9, w: 2.35, type: 'arch', ring: 0.5, mullion: 1 },
    { c: gcx, y: 8.3, h: 3.9, w: 2.35, type: 'arch', ring: 0.5, mullion: 1 },
    { c: -105.15, y: 8.3, h: 3.9, w: 2.35, type: 'arch', ring: 0.5, mullion: 1 },
    { c: gcx - 1.35, y: 14.3, h: 2.1, w: 0.36, type: 'rect' }, { c: gcx - 0.45, y: 14.3, h: 2.1, w: 0.36, type: 'rect' },
    { c: gcx + 0.45, y: 14.3, h: 2.1, w: 0.36, type: 'rect' }, { c: gcx + 1.35, y: 14.3, h: 2.1, w: 0.36, type: 'rect' },
    { c: gcx, y: 17.7, w: 0.75, type: 'circle', ring: 0.18 },
  ];
  const gf = facade([gx0, -245.2], [gx1, -245.2], N, 0, EA, gOps, {
    gable: GAP, T: 0.7, gd: 0.45, seg: 8,
    bands: [[1.35, 0.32, 0.14], [6.9, 0.85, 0.08], [7.75, 0.2, 0.14], [12.95, 0.5, 0.25, 'stone']],
  });
  // gable coping + apex finial (local coords of that facade: u along wall, outward +z)
  {
    const L = gf.L, hl = Math.hypot(L / 2, GAP - EA), ang = Math.atan2(GAP - EA, L / 2);
    gf.put(new THREE.BoxGeometry(hl + 0.5, 0.35, 0.95).rotateZ(ang).translate(L / 4, (EA + GAP) / 2 + 0.2, -0.3), 'tan');
    gf.put(new THREE.BoxGeometry(hl + 0.5, 0.35, 0.95).rotateZ(-ang).translate(3 * L / 4, (EA + GAP) / 2 + 0.2, -0.3), 'tan');
    gf.put(new THREE.CylinderGeometry(0.0, 0.42, 1.1, 8).translate(L / 2, GAP + 0.75, -0.3), 'tan');
    gf.put(new THREE.BoxGeometry(1.2, 0.5, 0.9).translate(L / 2, EA - 0.0, -0.2), 'tan');
  }
  // inner faces of the pavilion and its gable roof (ridge runs back to the main ridge)
  G.stone.push(kit.box(gx1 - gx0 - 0.4, EA, 5.4, gcx, 0, -241.7));
  const tg = (GAP - EA) / ((gx1 - gx0) / 2);
  const oG = 0.55, yeG = EA - oG * tg, zf = -245.2 - 0.35, zb = -232.7;
  slab([[gx0 - oG, yeG, zb], [gx0 - oG, yeG, zf], [gcx, GAP, zf], [gcx, GAP, zb]]);
  slab([[gcx, GAP, zb], [gcx, GAP, zf], [gx1 + oG, yeG, zf], [gx1 + oG, yeG, zb]]);
  // entrance steps and doors
  for (let i = 0; i < 5; i++) G.tan.push(kit.box(4.4, 0.17 * (5 - i), 0.36, -100.9, 0, -245.2 - 0.18 - 0.36 * i));
  G.tan.push(kit.box(0.5, 1.05, 2.1, -103.35, 0, -246.2), kit.box(0.5, 1.05, 2.1, -98.45, 0, -246.2));
  // the steps are walked on (raised strips: the walking plane stays flat outdoors); only the cheek blocks stop you
  for (let i = 0; i < 5; i++) raisedStrip(-102.92, -245.38 - 0.36 * i, -98.88, -245.38 - 0.36 * i, 0.18, 0.17 * (5 - i));
  for (const x of [-103.35, -98.45]) kit.collideBox(x, -246.2, 0.5, 2.1, 0, 1.05);
  {
    // the arch's doors (set back in the reveal): two glazed oak leaves, narrow sidelights, an oak transom, the fanlight
    const zd = -245.2 + 0.47, x0 = -102.2, x1 = -99.6, cx = -100.9;
    G.oak.push(kit.box(x1 - x0, 0.14, 0.16, cx, 3.0, zd), kit.box(x1 - x0, 0.12, 0.16, cx, 4.13, zd));
    for (const xb of [x0 + 0.05, cx - 0.45, cx + 0.45, x1 - 0.05]) G.oak.push(kit.box(0.1, 1.0, 0.14, xb, 3.14, zd));
    G.glass.push(new THREE.PlaneGeometry(x1 - x0, 1.0).rotateY(Math.PI).translate(cx, 3.64, zd + 0.02));
    G.stone.push(kit.box(x1 - x0 + 0.1, 5.7, 0.1, cx, 0, zd + 0.3));               // the dark vestibule behind
    for (const [a, b] of [[x0, x0 + 0.32], [x1 - 0.32, x1], [cx - 0.98, cx - 0.02], [cx + 0.02, cx + 0.98]]) {
      const w = b - a, c = (a + b) / 2;
      G.oak.push(kit.box(0.08, 3.0, 0.14, a + 0.04, 0, zd), kit.box(0.08, 3.0, 0.14, b - 0.04, 0, zd));
      G.oak.push(kit.box(w, 0.1, 0.14, c, 0, zd), kit.box(w, 0.12, 0.14, c, 2.88, zd));
      if (w > 0.5) { G.oak.push(kit.box(w, 0.7, 0.1, c, 0.1, zd)); G.oak.push(kit.box(w, 0.08, 0.12, c, 0.8, zd)); }
      G.glass.push(new THREE.PlaneGeometry(w - 0.12, w > 0.5 ? 2.0 : 2.75).rotateY(Math.PI).translate(c, w > 0.5 ? 1.86 : 1.5, zd - 0.08));
    }
    G.stone.push(kit.box(0.04, 0.2, 0.04, cx - 0.12, 1.3, zd - 0.1), kit.box(0.04, 0.2, 0.04, cx + 0.12, 1.3, zd - 0.1));   // pulls
    // the hanging lantern (the class of 1905's) on its chain under the arch
    // (low enough for the word on the fanlight to be read over it)
    const ly = 3.72, lz = -245.1;
    G.stone.push(kit.box(0.02, 5.75 - ly - 0.7, 0.02, cx, ly + 0.7, lz));
    G.stone.push(kit.box(0.36, 0.06, 0.36, cx, ly + 0.53, lz), kit.box(0.3, 0.05, 0.3, cx, ly, lz));
    G.glass.push(kit.box(0.26, 0.48, 0.26, cx, ly + 0.05, lz)); kit.lamp(cx, ly + 0.29, lz, 0.32, 40);
    G.stone.push(new THREE.CylinderGeometry(0.0, 0.24, 0.2, 4).rotateY(Math.PI / 4).translate(cx, ly + 0.69, lz));
  }
  yield;

  // a window on a flat face of a turret (its body is solid, so all of it stands on the face): the pane, the white sash,
  // stone jambs, sill and lintel. a = the way the face looks, apo = its distance from the turret's middle
  function turretWin(cx, cz, apo, a, y, w, h, jw = 0.15) {
    const put = (g, u, v, d, list) => G[list].push(g.translate(u, v, apo + d).rotateY(a).translate(cx, 0, cz));
    const t = Math.min(0.08, w * 0.09), bar = (u, v, bw, bh) => put(new THREE.PlaneGeometry(bw, bh), u, v, 0.05, 'sash');
    put(new THREE.PlaneGeometry(w, h), 0, y + h / 2, 0.02, 'glass');
    for (const s of [-1, 1]) { bar(s * (w - t) / 2, y + h / 2, t, h); put(new THREE.BoxGeometry(jw, h, 0.16), s * (w + jw) / 2, y + h / 2, 0.05, 'tan'); }
    bar(0, y + t / 2, w, t); bar(0, y + h - t / 2, w, t); bar(0, y + h * 0.62, w, t * 0.8);
    put(new THREE.BoxGeometry(w + 2 * jw + 0.1, 0.16, 0.24), 0, y - 0.08, 0.05, 'tan');
    put(new THREE.BoxGeometry(w + 2 * jw + 0.1, 0.3, 0.2), 0, y + h + 0.15, 0.05, 'tan');
  }

  // ------------------------------------------------------------ north-west polygonal turret (slate cap)
  {
    const cx = -110.2, cz = -243.45, r = 3.25, top = EA + 0.4;
    G.stone.push(new THREE.CylinderGeometry(r, r, top, 8).rotateY(Math.PI / 8).translate(cx, top / 2, cz));
    G.tan.push(new THREE.CylinderGeometry(r + 0.14, r + 0.14, 0.32, 8).rotateY(Math.PI / 8).translate(cx, 1.5, cz));
    G.tan.push(new THREE.CylinderGeometry(r + 0.1, r + 0.1, 0.22, 8).rotateY(Math.PI / 8).translate(cx, 8.85, cz));
    G.stone.push(new THREE.CylinderGeometry(r + 0.45, r + 0.25, 0.6, 8).rotateY(Math.PI / 8).translate(cx, top - 0.1, cz));
    G.stone.push(new THREE.CylinderGeometry(0.05, r + 0.55, 6.4, 8).rotateY(Math.PI / 8).translate(cx, top + 0.2 + 3.2, cz));
    G.tan.push(new THREE.CylinderGeometry(0.0, 0.18, 0.9, 6).translate(cx, top + 6.6 + 0.45, cz));
    // windows on the five outward faces
    const apo = r * Math.cos(Math.PI / 8);
    for (let k = 0; k < 8; k++) {
      const a = k * Math.PI / 4;
      const dx = Math.sin(a), dz = Math.cos(a);
      if (dx > 0.5 && dz > -0.2) continue;                   // faces buried in the building
      if (dz > 0.5) continue;
      const fw = 2 * r * Math.sin(Math.PI / 8);
      for (const [y, h] of [[2.0, 2.3], [5.7, 2.3], [9.3, 2.6]]) turretWin(cx, cz, apo, a, y, fw * 0.42, h);
    }
  }

  // ------------------------------------------------------------ the stair turret (red tile cap) at the courtyard corner, with the
  // accessible entrance (automatic doors) in its west face, where the floor plan puts it
  {
    const cx = -109.0, cz = -223.6, r = 2.3, top = EA + 1.4;
    G.stone.push(new THREE.CylinderGeometry(r, r, top, 8).rotateY(Math.PI / 8).translate(cx, top / 2, cz));
    G.stone.push(new THREE.CylinderGeometry(r + 0.3, r + 0.15, 0.5, 8).rotateY(Math.PI / 8).translate(cx, top - 0.08, cz));
    G.stone.push(new THREE.CylinderGeometry(r + 0.12, r + 0.12, 0.3, 8).rotateY(Math.PI / 8).translate(cx, 10.4, cz));
    G.tile.push(new THREE.CylinderGeometry(0.04, r + 0.45, 5.0, 8).rotateY(Math.PI / 8).translate(cx, top + 0.15 + 2.5, cz));
    const apo = r * Math.cos(Math.PI / 8);
    for (const [a, y, h] of [[-Math.PI * 0.75, 3.2, 1.6], [-Math.PI * 0.5, 6.8, 1.6], [-Math.PI * 0.25, 11.2, 1.4], [-Math.PI * 0.75, 11.2, 1.4], [Math.PI, 6.8, 1.6]]) turretWin(cx, cz, apo, a, y, 0.55, h, 0.12);
    // the doorway: a stone surround, a dark recess, the aluminium frame of the sliding glass doors
    const xf = cx - apo - 0.02, dw = 1.4, dh = 2.45;
    G.tan.push(kit.box(0.2, 0.3, dw + 0.5, xf - 0.05, dh, cz), kit.box(0.2, dh, 0.22, xf - 0.05, 0, cz - dw / 2 - 0.11), kit.box(0.2, dh, 0.22, xf - 0.05, 0, cz + dw / 2 + 0.11));
    G.stone.push(kit.box(0.04, dh, dw, xf + 0.02, 0, cz));
    doorAt({ w: dw + 0.06, h: dh, leaf: 2.1 }, { x: xf - 0.03, z: cz, nx: -1, nz: 0 }, (role, g) => G[role === 'glass' ? 'glass' : role === 'pull' ? 'oak' : 'sash'].push(g));
    G.stone.push(kit.box(1.4, 0.04, 2.0, xf - 0.7, 0, cz));
    kit.collideBox(cx, cz - 1.55, 4.6, 1.5, 0, top); kit.collideBox(cx, cz + 1.55, 4.6, 1.5, 0, top);
    kit.collideBox(cx + 0.9, cz, 2.8, 1.7, 0, top);
  }

  // ------------------------------------------------------------ the east doors on the south wing, up a flight of steps
  {
    const x = -81.55, z = eastZ, YD = 1.4;
    G.tan.push(kit.box(1.0, YD, 2.5, x + 0.5, 0, z));
    for (let i = 1; i <= 8; i++) G.tan.push(kit.box(0.3, YD - 0.175 * i, 2.5, x + 1.0 + 0.3 * (i - 1) + 0.15, 0, z));
    raisedStrip(x + 0.5, z - 0.75, x + 0.5, z + 0.75, 0.5, YD);
    for (let i = 1; i <= 8; i++) raisedStrip(x + 1.15 + 0.3 * (i - 1), z - 1.1, x + 1.15 + 0.3 * (i - 1), z + 1.1, 0.15, YD - 0.175 * i);
    for (const sd of [-1, 1]) {
      G.tan.push(kit.box(3.5, YD + 0.35, 0.32, x + 1.75, 0, z + sd * 1.41), kit.box(3.6, 0.12, 0.42, x + 1.8, YD + 0.35, z + sd * 1.41));
      kit.collideBox(x + 1.75, z + sd * 1.41, 3.5, 0.32, 0, YD + 0.5);
      G.stone.push(kit.box(0.05, 0.9, 0.05, x + 3.2, YD + 0.47, z + sd * 1.41));
    }
    // oak double doors with glass, an arched fanlight over them, recessed in the reveal
    const xd = x - 0.36;
    doorAt({ w: 1.7, h: 2.6, y0: YD, leaf: 2.45, wood: true }, { x: xd + 0.07, z, nx: 1, nz: 0 }, (role, g) => G[role === 'glass' ? 'glass' : role === 'pull' ? 'sash' : 'oak'].push(g));
    G.glass.push(new THREE.CircleGeometry(0.85, 12, 0, Math.PI).rotateY(Math.PI / 2).translate(xd + 0.05, YD + 2.25, z));
  }

  // ------------------------------------------------------------ the bell tower (132 ft, Altgeld Chimes)
  const tx0 = -95.0, tx1 = -86.35, tz0 = -245.2, tz1 = -236.6;
  const tcx = (tx0 + tx1) / 2, tcz = (tz0 + tz1) / 2, TW = tx1 - tx0;
  const yB0 = 14.4, yB1 = 26.8, yA1 = 29.4, yC = 30.4, yApex = 40.0;
  // lower shaft: skins with real window holes on the north and east faces, solid core behind
  G.stone.push(kit.box(TW - 0.5, yB0, (tz1 - tz0) - 0.5, tcx - 0.25, 0, tcz + 0.25));
  facade([tx0, tz0], [tx1, tz0], N, 0, yB0, [
    { c: tcx, y: 1.8, h: 2.3, w: 1.1, type: 'rect', sill: 1 },
    { c: tcx, y: 8.4, h: 4.0, w: 2.0, type: 'arch', ring: 0.5, mullion: 1 },
  ], { bands: [[7.0, 0.45, 0.3], [yB0 - 0.5, 0.5, 0.25]], T: 0.55 });
  facade([tx1, tz0], [tx1, tz1], E, 0, yB0, [
    { c: -241.7, y: 0, h: 3.4, w: 1.7, type: 'arch', ring: 0.55 },            // tower door (the chime-climb)
    { c: -241.2, y: 8.4, h: 4.0, w: 2.0, type: 'arch', ring: 0.5, mullion: 1 },
  ], { bands: [[7.0, 0.45, 0.3], [yB0 - 0.5, 0.5, 0.25]], T: 0.55 });
  G.stone.push(kit.box(0.1, 3.0, 1.5, tx1 - 0.24, 0, -241.7));                       // door leaf
  for (const [w, d, x, z] of [[TW + 0.6, 0.3, tcx, tz1 + 0.15], [0.3, tz1 - tz0 + 0.6, tx0 - 0.15, tcz]])
    G.tan.push(kit.box(w, 0.5, d, x, yB0 - 0.5, z));
  // belfry: four pierced walls, three tall arched openings each, with iron grilles; floor + ceiling inside
  const bW = 1.45, bOff = [-2.0, 0, 2.0];
  const faces = [[[tx0, tz0], [tx1, tz0], N, tcx], [[tx1, tz0], [tx1, tz1], E, tcz], [[tx0, tz1], [tx1, tz1], S, tcx], [[tx0, tz0], [tx0, tz1], W, tcz]];
  for (const [p0, p1, n, c] of faces) {
    const f = facade(p0, p1, n, yB0, yB1, bOff.map(d => ({ c: c + d, y: yB0 + 0.4, h: 11.4, w: bW, type: 'arch', ring: 0.32, glass: false })), { T: 0.6, seg: 8, keepBack: true, bands: [[yB1 - 0.3, 0.3, 0.18]] });
    for (const d of bOff) {
      const u = f.U(c + d);
      for (const du of [-0.36, 0.36]) f.put(new THREE.BoxGeometry(0.08, 10.7, 0.08).translate(u + du, yB0 + 0.4 + 5.35, -0.3), 'stone');
      for (let k = 1; k <= 6; k++) f.put(new THREE.BoxGeometry(bW, 0.07, 0.07).translate(u, yB0 + 0.4 + k * 1.55, -0.3), 'stone');
    }
    // arcade stage: six small arches
    const af = facade(p0, p1, n, yB1, yA1, [-2.25, -1.35, -0.45, 0.45, 1.35, 2.25].map(d => ({ c: c + d, y: yB1 + 0.3, h: 1.85, w: 0.58, type: 'arch', glass: false })), { T: 0.35, seg: 5 });
    void af;
  }
  G.stone.push(kit.box(TW - 1.0, 0.3, (tz1 - tz0) - 1.0, tcx, yB0, tcz));
  G.stone.push(kit.box(TW - 0.6, 0.4, (tz1 - tz0) - 0.6, tcx, yB1 - 0.4, tcz));
  G.stone.push(kit.box(TW - 1.2, yA1 - yB1, (tz1 - tz0) - 1.2, tcx, yB1, tcz));    // dark core behind the arcade
  // corbelled cornice
  G.stone.push(kit.box(TW + 0.5, 0.45, (tz1 - tz0) + 0.5, tcx, yA1, tcz));
  G.tan.push(kit.box(TW + 0.9, 0.55, (tz1 - tz0) + 0.9, tcx, yA1 + 0.45, tcz));
  // pyramid roof, steep red tile, with a cross finial
  {
    const half = TW / 2 + 0.55, yb = yC - 0.05;
    const c = (x, z) => [tcx + x, yb, tcz + z];
    const ap = [tcx, yApex, tcz];
    slab([c(-half, -half), c(half, -half), ap], 0.2); slab([c(half, -half), c(half, half), ap], 0.2);
    slab([c(half, half), c(-half, half), ap], 0.2); slab([c(-half, half), c(-half, -half), ap], 0.2);
    G.tan.push(kit.box(0.14, 1.0, 0.14, tcx, yApex - 0.1, tcz), kit.box(0.6, 0.12, 0.12, tcx, yApex + 0.55, tcz), kit.box(0.12, 0.12, 0.6, tcx, yApex + 0.55, tcz));
  }
  // round corner shafts with conical stone caps
  for (const [sx, sz] of [[tx0, tz0], [tx1, tz0], [tx1, tz1], [tx0, tz1]]) {
    const x = sx + (sx < tcx ? 0.35 : -0.35), z = sz + (sz < tcz ? 0.35 : -0.35);
    const y0 = sz > tcz && sx < tcx ? EA + 2 : 7.45;
    G.stone.push(kit.cyl(1.08, 1.08, yC + 0.3 - y0, x, y0, z, 12, true));
    G.tan.push(kit.cyl(1.24, 1.24, 0.4, x, yC + 0.3, z, 12));
    G.stone.push(kit.cyl(0.0, 1.12, 3.8, x, yC + 0.7, z, 12, true));
    G.tan.push(kit.cyl(0.04, 0.13, 0.7, x, yC + 4.5, z, 6));
    G.tan.push(kit.cyl(1.15, 1.15, 0.3, x, yB0 - 0.4, z, 12, true));
  }
  // bells: 15 in a frame (only glimpsed through the openings)
  {
    const prof = [[0.02, 0.95], [0.25, 0.9], [0.34, 0.45], [0.5, 0.0], [0.42, 0.0]].map(([r, y]) => new THREE.Vector2(r, y));
    const s = [1.4, 1.25, 1.12, 1.0, 0.95, 0.88, 0.82, 0.78, 0.74, 0.7, 0.66, 0.63, 0.6, 0.57, 0.55];
    for (let i = 0; i < 15; i++) {
      const ring = i < 6 ? 0 : 1, k = ring ? i - 6 : i, cnt = ring ? 9 : 6;
      const a = k / cnt * Math.PI * 2 + ring * 0.3, rr = ring ? 2.6 : 1.3;
      const y = ring ? 21.8 : 17.4;
      G.stone.push(new THREE.LatheGeometry(prof, 6).scale(s[i], s[i], s[i]).translate(tcx + Math.cos(a) * rr, y, tcz + Math.sin(a) * rr));
    }
    G.stone.push(kit.box(TW - 1.6, 0.25, 0.3, tcx, 20.9, tcz), kit.box(0.3, 0.25, (tz1 - tz0) - 1.6, tcx, 20.9, tcz));
  }

  // ------------------------------------------------------------ roofs (red clay tile)
  hip(-126.6, -86.35, -240.25, -225.1, EA, 40, 0.7);             // north range (1897)
  hip(-86.35, -76.05, -238.7, -225.4, EA, 40, 0.7);              // north-east block
  hip(-110.4, -81.55, -225.2, -188.3, ED, 34, 0.7, 4.6);          // south wing, flat-topped hip
  hip(-118.75, -110.4, -199.55, -188.1, EE, 40, 0.6);            // small south-west wing

  // ------------------------------------------------------------ the "mysterious basement door" (west side of the south wing, in the courtyard)
  {
    const x = -110.4, z = secretZ;
    // little gabled stone porch over steps that drop to the basement
    G.tan.push(kit.box(1.8, 2.7, 0.4, x - 0.9, 0, z - 1.0), kit.box(1.8, 2.7, 0.4, x - 0.9, 0, z + 1.0));
    G.tan.push(kit.box(2.1, 0.35, 2.7, x - 1.0, 2.7, z));
    const gpts = (s) => [[x + 0.2, 3.05, z + s * 1.45], [x - 2.1, 3.05, z + s * 1.45], [x - 2.1, 4.05, z], [x + 0.2, 4.05, z]];
    slab(gpts(1), 0.18, 'tan'); slab(gpts(-1), 0.18, 'tan');
    G.tan.push(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(x - 1.85, 3.05, z - 1.2), new THREE.Vector3(x - 1.85, 3.05, z + 1.2), new THREE.Vector3(x - 1.85, 3.95, z)]));
    G.tan[G.tan.length - 1].computeVertexNormals();
    // dark stairwell: steps going down (sunk into the ground), a low iron rail, and the door
    G.stone.push(kit.box(1.65, 0.04, 1.55, x - 0.9, 0.0, z));            // dark landing patch read from above
    G.glass.push(kit.box(0.06, 1.95, 0.95, x + 0.25, 0, z));                // the door itself (recessed)
    G.tan.push(kit.box(0.25, 0.2, 1.35, x + 0.02, 2.05, z));               // lintel
    kit.collideBox(x - 0.9, z - 1.0, 1.8, 0.4, 0, 2.7); kit.collideBox(x - 0.9, z + 1.0, 1.8, 0.4, 0, 2.7);
  }

  // ------------------------------------------------------------ lettering (one canvas, one mesh)
  const group = new THREE.Group();
  {
    const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 512; const g = cv.getContext('2d');
    const TX = { pos: [], uv: [] };
    const cellUV = (x, y, w, h) => ({ u0: x / 1024, u1: (x + w) / 1024, v0: 1 - (y + h) / 512, v1: 1 - y / 512 });
    // quad centred c = [x, y, z], w x h metres, facing outward normal n = [nx, nz]
    const tq = (c, w, h, n, uv) => {
      const rx = n[1], rz = -n[0], P = (a, b) => [c[0] + rx * a * w / 2, c[1] + b * h / 2, c[2] + rz * a * w / 2];
      const q = [P(-1, -1), P(1, -1), P(1, 1), P(-1, 1)], t = [[uv.u0, uv.v0], [uv.u1, uv.v0], [uv.u1, uv.v1], [uv.u0, uv.v1]];
      for (const i of [0, 1, 2, 0, 2, 3]) { TX.pos.push(...q[i]); TX.uv.push(...t[i]); }
    };
    const serif = 'Georgia, "Times New Roman", serif';
    // LAW BUILDING, carved: a recessed panel, the letters cut (dark) with a lit lower lip
    g.fillStyle = '#9a8870'; g.fillRect(0, 0, 640, 100); g.fillStyle = '#8a7862'; g.fillRect(8, 8, 624, 84);
    g.font = `700 62px ${serif}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = '#cdbb9c'; g.fillText('LAW  BUILDING', 322, 55); g.fillStyle = '#3e3328'; g.fillText('LAW  BUILDING', 320, 52);
    const uLaw = cellUV(0, 0, 640, 100);
    // the fanlight: dark glazing behind a semicircle of bars, the gilt MATHEMATICS round the arc
    {
      const ox = 0, oy = 110, W = 512, H = 256, cx = ox + W / 2, cy = oy + H, R = 252;
      g.save(); g.beginPath(); g.arc(cx, cy, R, Math.PI, 2 * Math.PI); g.closePath(); g.clip();
      g.fillStyle = '#16130f'; g.fillRect(ox, oy, W, H);
      g.strokeStyle = '#3a2a1a'; g.lineWidth = 7; g.beginPath(); g.arc(cx, cy, R - 4, Math.PI, 2 * Math.PI); g.stroke();
      g.beginPath(); g.arc(cx, cy, 70, Math.PI, 2 * Math.PI); g.stroke();
      for (let i = 1; i < 6; i++) { const a = Math.PI + Math.PI * i / 6; g.beginPath(); g.moveTo(cx + Math.cos(a) * 70, cy + Math.sin(a) * 70); g.lineTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R); g.stroke(); }
      const word = 'MATHEMATICS', rr = 168; g.font = `700 40px ${serif}`; g.fillStyle = '#d9b553';
      const span = Math.PI * 0.74; for (let i = 0; i < word.length; i++) {
        const a = Math.PI + (Math.PI - span) / 2 + span * (i + 0.5) / word.length;
        g.save(); g.translate(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); g.rotate(a + Math.PI / 2); g.fillText(word[i], 0, 0); g.restore();
      }
      g.restore();
    }
    const uFan = cellUV(0, 110, 512, 256);
    // 1409 on the jamb
    g.fillStyle = '#e9e4d6'; g.fillRect(660, 0, 120, 60); g.strokeStyle = '#2a2a2a'; g.lineWidth = 3; g.strokeRect(663, 3, 114, 54);
    g.font = '700 38px Helvetica, Arial, sans-serif'; g.fillStyle = '#1b1b1b'; g.fillText('1409', 720, 32);
    const u1409 = cellUV(660, 0, 120, 60);
    // the bronze memorial plaque
    {
      const ox = 560, oy = 110, W = 240, H = 300;
      g.fillStyle = '#3b453f'; g.fillRect(ox, oy, W, H); g.fillStyle = '#56645b'; g.fillRect(ox + 5, oy + 5, W - 10, H - 10);
      g.fillStyle = '#2e3631'; for (const [px, py] of [[14, 14], [W - 14, 14], [14, H - 14], [W - 14, H - 14]]) { g.beginPath(); g.arc(ox + px, oy + py, 4, 0, 7); g.fill(); }
      const L = (t, y, px, w8 = 700) => { g.font = `${w8} ${px}px ${serif}`; g.fillStyle = '#c8d0c2'; g.fillText(t, ox + W / 2, oy + y, W - 34); };
      L('ALTGELD HALL', 40, 24); L('IN MEMORY OF', 74, 14, 600); L('JOHN PETER ALTGELD', 98, 16); L('1848 – 1902', 120, 14, 600);
      L('GOVERNOR OF ILLINOIS', 148, 13, 600); L('AND A TRUSTEE OF THE', 166, 13, 600); L('UNIVERSITY OF ILLINOIS', 184, 13, 600); L('1892 – 1896', 202, 13, 600);
      g.fillStyle = 'rgba(200,208,194,0.5)'; for (let i = 0; i < 4; i++) g.fillRect(ox + 40 + (i % 2) * 10, oy + 226 + i * 15, W - 80 - (i % 2) * 20, 4);
    }
    const uPlq = cellUV(560, 110, 240, 300);
    const zf = -245.2;
    tq([-100.9, 7.32, zf - 0.09], 3.4, 0.53, [0, -1], uLaw);                     // on the belt course over the arch
    tq([-100.9, 4.25 + 0.675, zf + 0.44], 2.7, 1.35, [0, -1], uFan);               // the fanlight, in the arch
    tq([-102.62, 2.35, zf - 0.012], 0.3, 0.15, [0, -1], u1409);                   // the right-hand jamb (as you face the doors)
    tq([-104.95, 2.2, zf - 0.012], 0.62, 0.78, [0, -1], uPlq);                   // beside the arch, under the small window
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
    const mat = fogify(new THREE.MeshStandardMaterial({ map: tex, roughness: 0.75, metalness: 0.0, alphaTest: 0.4 }));
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(TX.pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(TX.uv, 2)); geo.computeVertexNormals();
    const me = new THREE.Mesh(geo, mat); me.castShadow = false; me.receiveShadow = true; me.name = 'altgeld-lettering'; group.add(me);
  }

  // ------------------------------------------------------------ merge
  for (const k of ['stone', 'tan', 'tile', 'glass', 'sash', 'oak']) if (G[k].length) group.add(yield* kit.mergeSteps(G[k], M[k], { shadow: k !== 'glass' && k !== 'sash' }));

  return {
    object: group,
    interact: [
      { id: 'altgeld-chimes', x: -84.1, z: -241.7, r: 4, label: 'Climb to the Altgeld chimes', bell: [tcx, 20.5, tcz] },
      { id: 'altgeld-secret', x: -112.2, z: secretZ, r: 2.5, label: 'A mysterious basement door' },
    ],
  };
}
