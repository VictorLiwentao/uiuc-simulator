// Main Library (1408 W Gregory Dr; Charles A. Platt, 1929): the public floors from the lower level to the third.
//
// How it is laid out: everything is written in WORLD metres (x east, z south, y up) and turned into the kit's local
// frame at the end of build() (toLocal; door 0 faces east, so the turn is a quarter the other way from Siebel's).
// Floor heights: lower level -3.9, first 0, second 5.4, third 10.0. Room positions, corridors, stairs, lifts and
// room numbers come from the university's Facility Access Maps for building 0041 (floors 00-04), registered on
// the footprint by the lift shafts; the special spaces are built by hand on top of that plan.
//
// What it models:
//  - First floor: the east narthex behind the three Wright-Street-side arches (glazed screens with fanlights, three
//    pairs of inner doors), Marshall Gallery (the east foyer: pale marble walls and pilasters, brass chandeliers, a
//    laylight, display cases, six presidential portraits), the twin grand stairs (STAIR4 north, STAIR3 south: white
//    marble flights, dark fumed-oak panelling, black wrought-iron balustrades, blue-banded coffered ceilings with
//    chandeliers, Barry Faulkner's "Four Hemispheres" roundels on the landing walls), the east-west hall to the
//    North-South Hallway (grey-and-white checkerboard terrazzo laid on the diagonal, cream walls with a dark rail,
//    framed prints, display cases, oak benches, globe pendants), the Gregory Drive vestibule with the Gallaudet
//    statue (D. C. French's plaster model) just inside, the south vestibule, corridor C0140 and room 146 out to the
//    north-west stair (STAIR2). Rooms 100, 101, 106, 109, 111, 112, 123 and the rest are closed doors with numbers.
//  - Second floor: the Main Reading Room, Room 200 (91 m long; sage walls, beamed cream ceiling, two rows of drum
//    pendants, low oak bookcases all round, long oak tables; 23 arched windows, each with a stained-glass printer's
//    mark and four small corner squares), the landing hall 200B between the stairs, Room 204, the Circulation and
//    Card Catalog Room (the old delivery room: a clerestoried nave over two aisles, the circulation desk, rows of card
//    catalog cabinets) with the glazed entrance to the main stacks behind (a partial view only), the corridors north
//    and south (doors to 202, 203, 209, 213, 220, 225, 233/235 restrooms, 246 History, Philosophy & Newspaper), and
//    STAIR5 up to the third floor.
//  - Third floor: the corridor over the courts (windows on the roofs), the north arm to Room 346 (Rare Book &
//    Manuscript Library) and Room 321 (International and Area Studies Library) by STAIR5; other rooms closed.
//  - Lower level: the north-west entrance (vestibule 0054A at the foot of its ramp), STAIR2 up to room 146, the
//    corridor with the all-gender and other restrooms, lecture room 66 (rows of tablet-arm seats, chalkboard).
// Not modelled: the bookstacks themselves (seen through the glass from Room 204), the fourth floor, the
// Undergraduate Library (a separate building). The printer's marks and the murals are drawn as stylised roundels
// (their real designs are not reproduced), the portraits carry no names, and no room carries a name sign that was
// not readable in a photo: doors show room numbers only.
//
// Photo sources (by page title): Wikimedia Commons "UIUC Library Hallway", "UIUC Library Lobby Chandelier",
// "UIUC Library Lockers 2021", "UIUC Library Gallaudet Memorial", "UIUC Library Main Stacks", "Atrium, Main
// Library-University of Illinois at Urbana-Champaign", "Main Library- Literature and Language-University of
// Illinois at Urbana-Champaign", "Library-University of Illinois at Urbana-Champaign 01-10", "Main Library-University
// of Illinois at Urbana-Champaign 01-14", "Library-doors", "University Library - UIUC - DSC09137"; UIHistories
// Project virtual tour, Main Library (stair with the Western hemisphere roundel, the gallery portraits, the stacks);
// University Library "Main Library" history pages (Room 200, the printer's marks by J. Scott Williams, the Faulkner
// murals, the Marshall Gallery and its six presidents); Google Street View (south and north-west entrances).
//
// Mission hooks (ik.spot ids, all visible): 'library-marshall-gallery', 'library-stairs' (north landing, the
// murals), 'library-reading-room' (Room 200), 'library-card-catalog' (Room 204), 'library-circulation' (the desk),
// 'library-stacks' (the glass at the stacks entrance), 'library-gallaudet' (the statue), 'library-hallway' (the
// North-South Hallway), 'library-room-66', 'library-hpnl' (door of 246), 'library-rbml' (Room 346), 'library-ias'
// (Room 321). Missions listen for 'spot:<id>'.
import * as THREE from 'three';

export const meta = {
  id: 'main-library', name: 'Main Library', osm: 'r1860882',
  doors: [
    { at: [-90.7, 290.9], half: 1.5, n: [1, 0] },                                           // the centre arch (main)
    { at: [-90.7, 284.15], half: 1.3, n: [1, 0], label: 'Enter Main Library (north arch)' },
    { at: [-90.7, 297.65], half: 1.3, n: [1, 0], label: 'Enter Main Library (south arch)' },
    { at: [-135.6, 244.9], half: 1.2, n: [0, -1], label: 'Enter Main Library (Gregory Drive)' },
    { at: [-135.1, 336.9], half: 1.2, n: [0, 1], label: 'Enter Main Library (south door)' },
    { at: [-176.8, 255.9], half: 1.0, n: [-1, 0], label: 'Enter Main Library (lower level, north-west)' },
  ],
};

export function build(ik, ctx) {
  const PI = Math.PI;
  const I = ctx && ctx.interiors;
  const hc = (h, k = 1) => new THREE.Color(h).multiplyScalar(k);
  // the local origin is door 0 as index.js snapped it (on the east facade, facing east)
  const D0 = I && I.doors ? I.doors.find(d => d.key === meta.id && d.door === 0) : null;
  const OX = D0 ? D0.x : -90.7, OZ = D0 ? D0.z : 290.9;
  ik.ambient = { sky: '#fff4e6', ground: '#e2d9c8', k: 1.0, env: 0.5 };
  ik.keyK = 0.3;

  const Y0 = -3.9, Y2 = 5.4, Y3 = 10.0;
  const FUN = {};                                   // handlers of the things to do (filled in near the end of build)
  const STK = { XR: (i) => -143.9 - i * 2.0, Z: [[281.5, 290.2], [292.6, 301.3]], N: 11 };   // the stacks' ranges
  const C = {
    oak: '#8a5a2f', oakD: '#583820', oakT: '#a87a48', oakL: '#c29460', oakL2: '#ffe2b4', goak: '#ffdcae', goakD: '#b98450',
    cream: '#e8dec7', creamL: '#f1eadb', ceil: '#efe7d5', sage: '#b2bc9e', sageD: '#929d80',
    stone: '#d5cab4', marble: '#e6dfd2', marbleW: '#efebe4', mauve: '#bfb2bb', iron: '#151515', brass: '#b8924a', gold: '#c9a24c',
    blue: '#2d4f88', terr: '#bea270', carpet: '#5a6577', vinyl: '#bdb6a6',
  };
  const WIN = { glow: true, window: true, color: new THREE.Color(0.58, 0.58, 0.58) }, DAY = { glow: true, window: true, color: new THREE.Color(0.8, 0.8, 0.8) };
  const WD = { preset: 'wood', color: C.oakD }, IRON = { preset: 'metal', color: C.iron }, BRASS = { preset: 'metal', color: C.brass };

  // ------------------------------------------------------------------ 2-D helpers (after Siebel)
  const area = (R) => { let a = 0; for (let i = 0; i < R.length; i++) { const p = R[i], q = R[(i + 1) % R.length]; a += p[0] * q[1] - q[0] * p[1]; } return a / 2; };
  const grow = (R, d) => {
    const s = area(R) > 0 ? 1 : -1, n = R.length, out = [];
    const nrm = (a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz) || 1; return s > 0 ? [dz / L, -dx / L] : [-dz / L, dx / L]; };
    for (let i = 0; i < n; i++) {
      const p = R[i], n1 = nrm(R[(i + n - 1) % n], p), n2 = nrm(p, R[(i + 1) % n]);
      const k = Math.max(0.35, 1 + n1[0] * n2[0] + n1[1] * n2[1]);
      out.push([p[0] + (n1[0] + n2[0]) / k * d, p[1] + (n1[1] + n2[1]) / k * d]);
    }
    return out;
  };
  const polyFill = (m, R, y, color, down = false) => {
    const f = THREE.ShapeUtils.triangulateShape(R.map(p => new THREE.Vector2(p[0], p[1])), []);
    for (const [i, j, k] of f) {
      let a = R[i], b = R[j], c = R[k];
      const ny = (b[1] - a[1]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[1] - a[1]);
      if ((ny < 0) !== down) [b, c] = [c, b];
      ik.quad(m, [a[0], y, a[1]], [b[0], y, b[1]], [c[0], y, c[1]], [c[0], y, c[1]], color);
    }
  };
  const STN = { preset: 'plaster', tile: 3.5, ns: 0.25 };
  const R4 = (x0, z0, x1, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
  const obox = (m, cx, cz, len, dep, y0, y1, ry, color) => ik.box(m, cx - len / 2, y0, cz - dep / 2, cx + len / 2, y1, cz + dep / 2, { ry, color });
  const kbox = ik.box;
  const wallS = (m, x0, z0, x1, z1, y0, y1, o) => {
    ik.box = (mm, a, b, c, d, e, f, oo = {}) => kbox.call(ik, mm, a, b, c, d, e, f, { ...oo, skip: (oo.skip || '') + (b <= y0 + 0.01 ? 'b' : '') + (e >= y1 - 0.01 ? 't' : '') });
    try { ik.wall(m, x0, z0, x1, z1, y0, y1, o); } finally { delete ik.box; }
  };
  // a quad (or triangle) facing nrm, whatever order its corners come in; uvs: optional [[u, v] x4]
  const face = (m, pts, nrm, color, uvs) => {
    let P = pts.length === 3 ? [pts[0], pts[1], pts[2], pts[2]] : pts.slice();
    let U = uvs ? (pts.length === 3 ? [uvs[0], uvs[1], uvs[2], uvs[2]] : uvs.slice()) : null;
    const a = P[0], b = P[1], d = pts.length === 3 ? P[2] : P[3];
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2];
    const N = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
    if (N[0] * nrm[0] + N[1] * nrm[1] + N[2] * nrm[2] < 0) {
      P = pts.length === 3 ? [P[0], P[2], P[1], P[1]] : [P[0], P[3], P[2], P[1]];
      if (U) U = pts.length === 3 ? [U[0], U[2], U[1], U[1]] : [U[0], U[3], U[2], U[1]];
    }
    let k = 0; ik.quad(m, P[0], P[1], P[2], P[3], color, U ? () => U[k++] : null);
  };

  // ------------------------------------------------------------------ walls, floors, ceilings (world coordinates)
  // openings: { c (centre along the wall), w, s (sill above y0) | a (absolute bottom), h (head above y0) | b (absolute top), g }
  const mk = (a, ops, Y) => (ops || []).map(p => ({ at: p.c - a - p.w / 2, w: p.w, y0: p.a ?? (Y + (p.s ?? 0)), y1: p.b ?? (Y + (p.h ?? 2.3)), glass: p.g }));
  const wallX = (z, xa, xb, y0, y1, ops, o = {}) => wallS(o.m || 'plaster', xa, z, xb, z, y0, y1, { thick: o.t ?? 0.3, color: o.c ?? C.cream, openings: mk(xa, ops, y0), window: o.win ?? WIN, collide: o.collide });
  const wallZ = (x, za, zb, y0, y1, ops, o = {}) => wallS(o.m || 'plaster', x, za, x, zb, y0, y1, { thick: o.t ?? 0.3, color: o.c ?? C.cream, openings: mk(za, ops, y0), window: o.win ?? WIN, collide: o.collide });
  const slab = (m, x0, z0, x1, z1, y, color, o = {}) => {
    if (o.uv) { ik.quad(m, [x0, y, z0], [x0, y, z1], [x1, y, z1], [x1, y, z0], color, o.uv); ik.box(m, x0, y - 0.15, z0, x1, y - 0.003, z1, { color, skip: 'tb' }); }
    else ik.box(m, x0, y - (o.t ?? 0.15), z0, x1, y, z1, { color, skip: 'b' });
    if (o.walk !== false) ik.floorZone(grow(R4(x0, z0, x1, z1), o.g ?? 0.15), y);
  };
  const ceil = (x0, z0, x1, z1, y, color = C.ceil, m = 'ceiling') => ik.ceiling(m, x0, z0, x1, z1, y, { color });
  // a box against a wall face: ax 'z' = the wall runs along z at x = c, the room on side s (+1: +x); u along, d out
  const wb = (m, ax, c, s, u0, u1, d0, d1, y0, y1, color) => ax === 'z' ? ik.box(m, c + s * d0, y0, u0, c + s * d1, y1, u1, { color }) : ik.box(m, u0, y0, c + s * d0, u1, y1, c + s * d1, { color });
  const ryOf = (ax, s) => ax === 'z' ? (s > 0 ? PI / 2 : -PI / 2) : (s > 0 ? 0 : PI);
  const at = (ax, c, s, u, d) => ax === 'z' ? [c + s * d, u] : [u, c + s * d];
  // honey-oak raised panelling (one atlas panel per bay), skirting and cap, fluted pilasters at the ends
  const panelling = (ax, c, s, u0, u1, y0, y1, o = {}) => {
    const dk = o.dk || '#7c5026', ry = ryOf(ax, s), pil = o.pil !== false && u1 - u0 > 1.0;
    const a0 = u0 + (pil ? 0.36 : 0), a1 = u1 - (pil ? 0.36 : 0);
    wb('paint', ax, c, s, u0, u1, 0, 0.02, y0, y1, '#a06c34');
    wb('paint', ax, c, s, u0, u1, 0, 0.05, y0, y0 + 0.24, dk);
    wb('paint', ax, c, s, u0, u1, 0, 0.08, y1 - 0.14, y1, dk);
    const H = y1 - y0 - 0.38, nr = Math.max(1, Math.round(H / 1.75)), n = Math.max(1, Math.round((a1 - a0) / (o.pitch || 1.3)));
    for (let i = 0; i < n; i++) for (let k = 0; k < nr; k++) {
      const u = a0 + (a1 - a0) * (i + 0.5) / n, yy = y0 + 0.24 + H * (k + 0.5) / nr, [x, z] = at(ax, c, s, u, 0.024);
      panel(SIGN, A.opanel, x, yy, z, (a1 - a0) / n, H / nr, ry);
    }
    if (pil) for (const u of [u0 + 0.18, u1 - 0.18]) {
      wb('paint', ax, c, s, u - 0.17, u + 0.17, 0, 0.11, y0, y1, '#b07a3e');
      const [x, z] = at(ax, c, s, u, 0.112); panel(SIGN, A.flute, x, (y0 + y1) / 2, z, 0.3, y1 - y0 - 0.5, ry);
    }
  };
  // a dado (cream walls with a dark-stained rail and base, as in the North-South Hallway)
  const dado = (ax, c, s, u0, u1, y) => { wb('wood', ax, c, s, u0, u1, 0, 0.04, y, y + 0.2, C.oakD); wb('wood', ax, c, s, u0, u1, 0, 0.05, y + 2.05, y + 2.15, C.oakD); };
  // the wrought-iron balustrade: square bars, scrolls between two rails, an oak handrail; a walker collider
  const iron = (xa, za, ya, xb, zb, yb, o = {}) => {
    const L = Math.hypot(xb - xa, zb - za); if (L < 0.05) return;
    const h = o.h ?? 0.95, n = Math.max(2, Math.round(L / 0.15)), ry = Math.atan2(-(zb - za), xb - xa);
    const pt = (f) => [xa + (xb - xa) * f, ya + (yb - ya) * f, za + (zb - za) * f];
    if (o.ornate) {   // cast-iron scroll panels (atlas cut-out) between square posts, a brass handrail
      const m = Math.max(1, Math.round(L / 0.8));
      for (let i = 0; i < m; i++) {
        const [x0, y0, z0] = pt(i / m), [x1, y1, z1] = pt((i + 1) / m), c2 = A.scroll;
        let k = 0; const U = [[c2.u0, c2.v0], [c2.u1, c2.v0], [c2.u1, c2.v1], [c2.u0, c2.v1]];
        ik.quad(SCR, [x0, y0 + 0.1, z0], [x1, y1 + 0.1, z1], [x1, y1 + h - 0.06, z1], [x0, y0 + h - 0.06, z0], null, () => U[k++]);
      }
      for (let i = 0; i <= m; i++) { const [x, y, z] = pt(i / m); ik.box(IRON, x - 0.016, y, z - 0.016, x + 0.016, y + h, z + 0.016, { skip: 'b' }); }
      ik.tube(IRON, [xa, ya + 0.1, za], [xb, yb + 0.1, zb], 0.016, 5);
      ik.tube(BRASS, [xa, ya + h + 0.02, za], [xb, yb + h + 0.02, zb], 0.033, 10);
      if (o.solid !== false) { const nx = -(zb - za) / L * 0.12, nz = (xb - xa) / L * 0.12; ik.solid([[xa + nx, za + nz], [xb + nx, zb + nz], [xb - nx, zb - nz], [xa - nx, za - nz]], Math.min(ya, yb) - 0.3, Math.max(ya, yb) + h); }
      return;
    }
    for (let i = 0; i <= n; i++) { const [x, y, z] = pt(i / n); ik.box(IRON, x - 0.01, y + 0.05, z - 0.01, x + 0.01, y + h, z + 0.01, { skip: 'tb' }); }
    const ns = Math.max(1, Math.round(L / 0.42));
    for (let i = 0; i < ns; i++) {
      const [x, y, z] = pt((i + 0.5) / ns);
      ik.geo(IRON, new THREE.TorusGeometry(0.12, 0.011, 4, 12), x, y + h * 0.55, z, { ry });
      ik.geo(IRON, new THREE.TorusGeometry(0.055, 0.009, 4, 8), x, y + h * 0.2, z, { ry });
    }
    ik.tube(IRON, [xa, ya + 0.12, za], [xb, yb + 0.12, zb], 0.012, 5);
    ik.tube(IRON, [xa, ya + h - 0.05, za], [xb, yb + h - 0.05, zb], 0.012, 5);
    ik.tube(WD, [xa, ya + h + 0.03, za], [xb, yb + h + 0.03, zb], 0.035, 8);
    if (o.solid !== false) { const nx = -(zb - za) / L * 0.12, nz = (xb - xa) / L * 0.12; ik.solid([[xa + nx, za + nz], [xb + nx, zb + nz], [xb - nx, zb - nz], [xa - nx, za - nz]], Math.min(ya, yb) - 0.3, Math.max(ya, yb) + h); }
  };
  const newel = (x, z, y) => { ik.box('wood', x - 0.13, y, z - 0.13, x + 0.13, y + 1.12, z + 0.13, { color: C.oakD }); ik.box('wood', x - 0.17, y + 1.12, z - 0.17, x + 0.17, y + 1.2, z + 0.17, { color: C.oakD }); ik.solidBox(x - 0.17, z - 0.17, x + 0.17, z + 0.17, y, y + 1.2); };
  const hand = (xa, za, ya, xb, zb, yb) => { ik.tube(WD, [xa, ya + 0.9, za], [xb, yb + 0.9, zb], 0.03, 6); for (const f of [0.1, 0.5, 0.9]) ik.tube(BRASS, [xa + (xb - xa) * f, ya + (yb - ya) * f + 0.9, za + (zb - za) * f], [xa + (xb - xa) * f, ya + (yb - ya) * f + 0.82, za + (zb - za) * f], 0.012, 4); };
  // light fittings
  const chand = (x, yTop, z, yc, o = {}) => {
    const r = o.r ?? 0.55, n = o.n ?? 8;
    ik.tube(BRASS, [x, yTop, z], [x, yc + 0.35, z], 0.02, 6);
    ik.geo(BRASS, new THREE.SphereGeometry(0.11, 10, 6), x, yc + 0.3, z);
    ik.geo(BRASS, new THREE.TorusGeometry(r, 0.026, 5, 22), x, yc, z, { rx: PI / 2 });
    ik.geo('glow', new THREE.SphereGeometry(0.24, 14, 6, 0, PI * 2, PI / 2, PI / 2), x, yc + 0.06, z, { color: hc('#ffe2b0', 2.0) });
    for (let i = 0; i < n; i++) {
      const a = i / n * PI * 2, px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r;
      ik.tube(BRASS, [x, yc + 0.06, z], [px, yc, pz], 0.012, 4);
      ik.cyl(BRASS, px, yc, pz, 0.03, 0.03, 0.12, { seg: 6 });
      ik.geo('glow', new THREE.SphereGeometry(0.055, 8, 6), px, yc + 0.18, pz, { color: hc('#ffd9a0', 3.4) });
    }
  };
  const globe = (x, yTop, z, y, r = 0.2) => { ik.tube(IRON, [x, yTop, z], [x, y + r, z], 0.01, 4); ik.cyl(BRASS, x, y + r - 0.03, z, 0.06, 0.08, 0.07, { seg: 10 }); ik.geo('glow', new THREE.SphereGeometry(r, 14, 10), x, y, z, { color: hc('#fff1d8', 2.1) }); };
  const drum = (x, yTop, z, y) => {
    ik.tube(IRON, [x, yTop, z], [x, y + 0.2, z], 0.012, 4);
    ik.geo('plaster', new THREE.CylinderGeometry(0.5, 0.44, 0.34, 18, 1, true), x, y + 0.05, z, { color: '#f6f1e6' });
    const ring = []; for (let i = 0; i < 14; i++) { const a = i / 14 * PI * 2; ring.push([x + Math.cos(a) * 0.44, z + Math.sin(a) * 0.44]); }
    polyFill('glow', ring, y - 0.11, hc('#fff3dc', 2.6), true);
  };
  const panelLight = (x, y, z, w, d, k = 2.6) => { ik.box('glow', x - w / 2, y - 0.02, z - d / 2, x + w / 2, y, z + d / 2, { color: hc('#fff4e2', k), skip: 't' }); };

  // ------------------------------------------------------------------ one texture atlas for every sign, painting and book (after Siebel)
  const AW = 2048, cv = document.createElement('canvas'), cells = [];
  function cell(w, h, draw) { const c = { w, h, draw, u0: 0, u1: 0, v0: 0, v1: 0 }; cells.push(c); return c; }
  function packAtlas() {
    let x = 0, y = 0, row = 0;
    for (const c of [...cells].sort((a, b) => b.h - a.h)) { if (x + c.w > AW) { x = 0; y += row + 4; row = 0; } c.x = x; c.y = y; x += c.w + 4; row = Math.max(row, c.h); }
    const AH = Math.ceil((y + row) / 4) * 4; cv.width = AW; cv.height = AH;
    const g = cv.getContext('2d');
    for (const c of cells) {
      g.save(); g.translate(c.x, c.y); g.beginPath(); g.rect(0, 0, c.w, c.h); g.clip(); c.draw(g, c.w, c.h); g.restore();
      c.u0 = (c.x + 1) / AW; c.u1 = (c.x + c.w - 1) / AW; c.v0 = 1 - (c.y + c.h - 1) / AH; c.v1 = 1 - (c.y + 1) / AH;
    }
  }
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const SIGN = { map: tex, rough: 0.6 }, GLOW = { glow: true, map: tex }, SCR = { map: tex, rough: 0.42, metal: 0.45, side: 'double' };
  ik.material(SCR).mat.alphaTest = 0.5;
  const F = 'system-ui, -apple-system, "Segoe UI", Helvetica, Arial, sans-serif', SERIF = 'Georgia, "Times New Roman", serif';
  function T(g, s, x, y, px, color = '#fff', weight = 700, align = 'left', font = F, maxW = 0) {
    g.font = `${weight} ${px}px ${font}`; g.fillStyle = color; g.textAlign = align; g.textBaseline = 'middle';
    if (maxW) { let p = px; while (g.measureText(s).width > maxW && p > 6) { p *= 0.94; g.font = `${weight} ${p}px ${font}`; } }
    g.fillText(s, x, y);
  }
  // a textured quad facing ry (0: faces +z, PI/2: +x), centred at (x, y, z)
  function panel(mat, uv, x, y, z, w, h, ry = 0, color) {
    const c = Math.cos(ry), s = Math.sin(ry), P = (lx, ly) => [x + lx * c, y + ly, z - lx * s];
    const U = [[uv.u0, uv.v0], [uv.u1, uv.v0], [uv.u1, uv.v1], [uv.u0, uv.v1]]; let k = 0;
    ik.quad(mat, P(-w / 2, -h / 2), P(w / 2, -h / 2), P(w / 2, h / 2), P(-w / 2, h / 2), color, () => U[k++]);
  }
  const roundel = (c, x, y, z, r, ry) => {
    const cs = Math.cos(ry), sn = Math.sin(ry), uc = (c.u0 + c.u1) / 2, vc = (c.v0 + c.v1) / 2, ur = (c.u1 - c.u0) / 2 * 0.98, vr = (c.v1 - c.v0) / 2 * 0.98, N = 28, R = r / 0.98;
    for (let i = 0; i < N; i++) {
      const a0 = i / N * PI * 2, a1 = (i + 1) / N * PI * 2, P = (a) => [x + Math.cos(a) * R * cs, y + Math.sin(a) * R, z - Math.cos(a) * R * sn], Q = (a) => [uc + Math.cos(a) * ur, vc + Math.sin(a) * vr];
      face(SIGN, [[x, y, z], P(a0), P(a1)], [sn, 0, cs], null, [[uc, vc], Q(a0), Q(a1)]);
    }
  };
  const sub = (c, f0, f1) => ({ u0: c.u0 + (c.u1 - c.u0) * f0, u1: c.u0 + (c.u1 - c.u0) * f1, v0: c.v0, v1: c.v1 });
  const seeded = (s) => () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const A = {};
  // room plaques: a dark bronze plate, raised serif numerals
  const PLQ = new Map();
  for (const n of ['66', '44', '26', '52', '128', '112', '123', '100', '101', '106', '100B', '111', '109', '103', '146H', '146I', '146J', '146K', '122', '126',
    '202', '203', '209', '213', '220', '225', '225B', '246', '230', '244', '222', '314', '316', '312', '310', '308', '306', '324', '322', '320', '323', '323C', '325', '321', '346', '328'])
    PLQ.set(n, cell(112, 40, (g, w, h) => { g.fillStyle = '#2e2922'; g.fillRect(0, 0, w, h); g.strokeStyle = '#9a8660'; g.lineWidth = 2; g.strokeRect(3, 3, w - 6, h - 6); T(g, n, w / 2, h / 2 + 1, 25, '#eee4cb', 700, 'center', SERIF, w - 18); }));
  const rest = (kind) => cell(80, 100, (g, w, h) => {
    g.fillStyle = '#2e2922'; g.fillRect(0, 0, w, h); g.fillStyle = '#eee4cb';
    const fig = (x, dress) => { g.beginPath(); g.arc(x, 24, 7, 0, PI * 2); g.fill(); if (dress) { g.beginPath(); g.moveTo(x - 4, 33); g.lineTo(x + 4, 33); g.lineTo(x + 11, 60); g.lineTo(x - 11, 60); g.fill(); g.fillRect(x - 6, 60, 4, 16); g.fillRect(x + 2, 60, 4, 16); } else { g.fillRect(x - 7, 33, 14, 26); g.fillRect(x - 7, 59, 6, 18); g.fillRect(x + 1, 59, 6, 18); } };
    if (kind === 'm') fig(40, false); else if (kind === 'w') fig(40, true); else { fig(27, false); fig(53, true); }
    g.fillStyle = '#9a8660'; g.fillRect(10, 86, w - 20, 3);
  });
  A.men = rest('m'); A.women = rest('w'); A.allg = rest('a');
  A.exit = cell(128, 48, (g, w, h) => { g.fillStyle = '#1a0606'; g.fillRect(0, 0, w, h); T(g, 'EXIT', w / 2, h / 2 + 1, 34, '#ff3b2f', 800, 'center', F); });
  // book spines on a shelf (four mixes)
  A.spines = [0, 1, 2, 3].map(k => cell(512, 76, (g, w, h) => {
    const r = seeded(97 + k * 131), PAL = ['#6c1d1d', '#1d3858', '#2c4a2b', '#7a5a2a', '#3a291c', '#8a3023', '#21303d', '#5b4a39', '#9c8462', '#40251b', '#1c2a21', '#7c694a', '#d3c6a2', '#4d1c2a'];
    g.fillStyle = '#22170f'; g.fillRect(0, 0, w, h);
    let x = 0;
    while (x < w) {
      const bw = 7 + r() * 13, bh = h * (0.68 + r() * 0.3), c = PAL[Math.floor(r() * PAL.length)];
      g.fillStyle = c; g.fillRect(x, h - bh, bw - 1, bh);
      g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(x + bw - 3, h - bh, 2, bh);
      if (r() < 0.6) { g.fillStyle = 'rgba(225,195,120,0.75)'; g.fillRect(x + 1, h - bh + 5 + r() * 6, bw - 3, 2); g.fillRect(x + 1, h - 9, bw - 3, 1.5); }
      x += bw;
    }
  }));
  // card catalog drawer fronts
  A.catalog = cell(256, 200, (g, w, h) => {
    g.fillStyle = '#5c3b21'; g.fillRect(0, 0, w, h);
    const cols = 5, rows = 8, cw = w / cols, rh = h / rows;
    for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
      const x = i * cw, y = j * rh;
      g.fillStyle = (i + j) % 3 ? '#7a5130' : '#734b2c'; g.fillRect(x + 2, y + 2, cw - 4, rh - 4);
      g.fillStyle = '#c9a24c'; g.fillRect(x + cw / 2 - 11, y + 5, 22, 9); g.fillStyle = '#efe6cf'; g.fillRect(x + cw / 2 - 9, y + 6.5, 18, 6);
      g.fillStyle = '#b8924a'; g.beginPath(); g.arc(x + cw / 2, y + rh - 6, 3, 0, PI * 2); g.fill();
    }
  });
  // the presidents' portraits (no names): dark grounds, dark coats, white collars
  A.portraits = [0, 1, 2, 3, 4, 5].map(k => cell(160, 200, (g, w, h) => {
    const r = seeded(7 + k * 53), bg = ['#3a2f22', '#2c2a26', '#40342a', '#2a2620', '#3b3326', '#33291f'][k];
    const gr = g.createRadialGradient(w * 0.5, h * 0.35, 10, w * 0.5, h * 0.45, w * 0.9); gr.addColorStop(0, '#6b5a43'); gr.addColorStop(1, bg); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = '#16130f'; g.beginPath(); g.moveTo(w * 0.12, h); g.quadraticCurveTo(w * 0.18, h * 0.58, w * 0.5, h * 0.55); g.quadraticCurveTo(w * 0.82, h * 0.58, w * 0.88, h); g.fill();
    g.fillStyle = '#e8e2d4'; g.beginPath(); g.moveTo(w * 0.42, h * 0.56); g.lineTo(w * 0.5, h * 0.72); g.lineTo(w * 0.58, h * 0.56); g.fill();
    g.fillStyle = '#c99c78'; g.beginPath(); g.ellipse(w * 0.5, h * 0.4, w * 0.15, h * 0.14, 0, 0, PI * 2); g.fill();
    g.fillStyle = 'rgba(80,50,30,0.35)'; g.beginPath(); g.ellipse(w * 0.56, h * 0.42, w * 0.07, h * 0.1, 0, 0, PI * 2); g.fill();
    g.fillStyle = ['#cfcac0', '#5a4632', '#8d8578', '#3a2c20', '#b9b3a8', '#6d5a44'][k];
    g.beginPath(); g.ellipse(w * 0.5, h * 0.3 - r() * 4, w * 0.16, h * 0.07, 0, PI, 0); g.fill();
    if (k % 2) { g.beginPath(); g.ellipse(w * 0.5, h * 0.5, w * 0.1, h * 0.05, 0, 0, PI); g.fill(); }
  }));
  // the Four Hemispheres (stylised roundels on oak, after Barry Faulkner's murals)
  const land = (g, pts, cx, cy, R, col) => { g.fillStyle = col; g.beginPath(); pts.forEach(([a, b], i) => { const x = cx + a * R, y = cy + b * R; if (i) g.lineTo(x, y); else g.moveTo(x, y); }); g.closePath(); g.fill(); };
  const mural = (kind) => cell(384, 384, (g, w, h) => {
    g.fillStyle = C.oak; g.fillRect(0, 0, w, h);
    const cx = w / 2, cy = h / 2, R = w * 0.44;
    g.fillStyle = '#b08d4a'; g.beginPath(); g.arc(cx, cy, R + 12, 0, PI * 2); g.fill();
    const sea = g.createRadialGradient(cx - R * 0.3, cy - R * 0.3, 10, cx, cy, R);
    if (kind === 'cel') { sea.addColorStop(0, '#2a3f6e'); sea.addColorStop(1, '#101a36'); } else { sea.addColorStop(0, '#5f9aa0'); sea.addColorStop(1, '#2a5a66'); }
    g.fillStyle = sea; g.beginPath(); g.arc(cx, cy, R, 0, PI * 2); g.fill();
    g.save(); g.beginPath(); g.arc(cx, cy, R, 0, PI * 2); g.clip();
    const L = '#c8a55e', L2 = '#8f9a5a';
    if (kind === 'west') {
      land(g, [[-0.55, -0.75], [-0.1, -0.8], [0.15, -0.55], [0.0, -0.3], [-0.15, -0.1], [-0.05, 0.05], [-0.25, 0.0], [-0.45, -0.25], [-0.6, -0.5]], cx, cy, R, L);
      land(g, [[-0.05, 0.08], [0.25, 0.12], [0.4, 0.3], [0.3, 0.55], [0.12, 0.85], [0.0, 0.6], [-0.08, 0.3]], cx, cy, R, L2);
      land(g, [[0.2, -0.85], [0.4, -0.8], [0.35, -0.65], [0.22, -0.7]], cx, cy, R, '#e8e2cf');
    } else if (kind === 'east') {
      land(g, [[-0.45, -0.55], [0.6, -0.65], [0.75, -0.3], [0.55, -0.05], [0.35, 0.05], [0.15, -0.1], [-0.2, -0.15], [-0.4, -0.3]], cx, cy, R, L);
      land(g, [[-0.4, -0.12], [-0.05, -0.1], [0.15, 0.1], [0.05, 0.4], [-0.1, 0.7], [-0.25, 0.4], [-0.45, 0.1]], cx, cy, R, L2);
      land(g, [[0.45, 0.35], [0.7, 0.35], [0.72, 0.55], [0.5, 0.55]], cx, cy, R, L);
    } else if (kind === 'polar') {
      land(g, [[-0.15, -0.2], [0.2, -0.25], [0.25, 0.1], [-0.05, 0.25], [-0.25, 0.05]], cx, cy, R, '#eef0ea');
      land(g, [[-0.9, -0.2], [-0.5, -0.6], [-0.35, -0.35], [-0.6, 0.1], [-0.9, 0.2]], cx, cy, R, L);
      land(g, [[0.3, -0.85], [0.9, -0.3], [0.85, 0.3], [0.5, 0.2], [0.35, -0.3]], cx, cy, R, L2);
      land(g, [[-0.4, 0.5], [0.3, 0.45], [0.5, 0.9], [-0.5, 0.9]], cx, cy, R, L);
    } else {
      const r = seeded(31); g.fillStyle = '#f2e3b0';
      for (let i = 0; i < 90; i++) { const a = r() * PI * 2, d = Math.sqrt(r()) * R; g.beginPath(); g.arc(cx + Math.cos(a) * d, cy + Math.sin(a) * d, 0.8 + r() * 1.8, 0, PI * 2); g.fill(); }
      g.strokeStyle = 'rgba(214,180,100,0.8)'; g.lineWidth = 2;
      for (let k = 0; k < 6; k++) { g.beginPath(); let a = r() * PI * 2, d = R * (0.2 + r() * 0.6); g.moveTo(cx + Math.cos(a) * d, cy + Math.sin(a) * d); for (let j = 0; j < 4; j++) { a += (r() - 0.5) * 0.8; d += (r() - 0.5) * R * 0.3; g.lineTo(cx + Math.cos(a) * d, cy + Math.sin(a) * d); } g.stroke(); }
      g.strokeStyle = '#b08d4a'; g.lineWidth = 10; g.beginPath(); g.arc(cx, cy, R * 0.86, 0, PI * 2); g.stroke();
    }
    if (kind !== 'cel') { g.strokeStyle = 'rgba(240,230,200,0.35)'; g.lineWidth = 1.5; for (let k = -2; k <= 2; k++) { g.beginPath(); g.ellipse(cx, cy, R * Math.abs(Math.cos(k * 0.6)) + 0.1, R, 0, 0, PI * 2); g.stroke(); g.beginPath(); g.moveTo(cx - R, cy + k * R * 0.38); g.lineTo(cx + R, cy + k * R * 0.38); g.stroke(); } }
    g.restore();
    g.strokeStyle = '#6e5426'; g.lineWidth = 4; g.beginPath(); g.arc(cx, cy, R + 12, 0, PI * 2); g.stroke();
  });
  // the stair hall: honey-oak raised panel, a fluted pilaster face, the blue-and-gold coffered ceiling, cast-iron scrolls
  A.opanel = cell(160, 224, (g, w, h) => {
    const gr = (x0, y0, x1, y1, a, b) => { const q = g.createLinearGradient(x0, y0, x1, y1); q.addColorStop(0, a); q.addColorStop(1, b); return q; };
    g.fillStyle = '#b07a3e'; g.fillRect(0, 0, w, h);                                       // stiles and rails
    const R = seeded(77); g.globalAlpha = 0.12; for (let i = 0; i < 40; i++) { g.fillStyle = R() > 0.5 ? '#5a3816' : '#e0b070'; g.fillRect(R() * w, 0, 1 + R() * 2, h); } g.globalAlpha = 1;
    const m = 22, b = 12;                                                                   // the raised field with bevelled edges
    g.fillStyle = gr(0, m, 0, m + b, '#e2b06c', '#c58d4a'); g.beginPath(); g.moveTo(m, m); g.lineTo(w - m, m); g.lineTo(w - m - b, m + b); g.lineTo(m + b, m + b); g.fill();
    g.fillStyle = '#7e5226'; g.beginPath(); g.moveTo(m, h - m); g.lineTo(w - m, h - m); g.lineTo(w - m - b, h - m - b); g.lineTo(m + b, h - m - b); g.fill();
    g.fillStyle = '#d8a560'; g.beginPath(); g.moveTo(m, m); g.lineTo(m + b, m + b); g.lineTo(m + b, h - m - b); g.lineTo(m, h - m); g.fill();
    g.fillStyle = '#8a5a2a'; g.beginPath(); g.moveTo(w - m, m); g.lineTo(w - m - b, m + b); g.lineTo(w - m - b, h - m - b); g.lineTo(w - m, h - m); g.fill();
    g.fillStyle = gr(0, 0, w, h, '#cf9952', '#b9803f'); g.fillRect(m + b, m + b, w - 2 * (m + b), h - 2 * (m + b));
    g.globalAlpha = 0.1; for (let i = 0; i < 26; i++) { g.fillStyle = R() > 0.5 ? '#6a4219' : '#f0c27e'; g.fillRect(m + b + R() * (w - 2 * (m + b)), m + b, 1 + R() * 2, h - 2 * (m + b)); } g.globalAlpha = 1;
    g.strokeStyle = 'rgba(60,35,12,0.55)'; g.lineWidth = 2; g.strokeRect(m - 1, m - 1, w - 2 * m + 2, h - 2 * m + 2);
  });
  A.flute = cell(64, 256, (g, w, h) => {
    g.fillStyle = '#c38c48'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 5; i++) { const x = 8 + i * 12; const q = g.createLinearGradient(x - 4, 0, x + 4, 0); q.addColorStop(0, '#7a4c22'); q.addColorStop(0.5, '#a36d36'); q.addColorStop(1, '#e8b876'); g.fillStyle = q; g.fillRect(x - 4, 14, 8, h - 28); }
    g.fillStyle = '#8a5a2a'; g.fillRect(0, 0, w, 6); g.fillRect(0, h - 6, w, 6);
  });
  A.coffer = cell(512, 512, (g, w, h) => {
    const B = '#1d2c74', GD = '#c9a24a';
    g.fillStyle = B; g.fillRect(0, 0, w, h);
    g.fillStyle = GD; g.fillRect(30, 30, w - 60, h - 60);
    g.fillStyle = '#cfd0cf'; g.fillRect(36, 36, w - 72, h - 72);                            // the grey ornament band
    g.strokeStyle = '#7d87a3'; g.lineWidth = 2;
    for (let i = 0; i < 26; i++) for (const [x, y, r] of [[48 + i * 16.6, 52, 6], [48 + i * 16.6, h - 52, 6], [52, 48 + i * 16.6, 6], [w - 52, 48 + i * 16.6, 6]]) { g.beginPath(); g.arc(x, y, r, 0, PI * 1.5); g.stroke(); }
    g.fillStyle = B; g.fillRect(70, 70, w - 140, h - 140); g.fillStyle = GD; g.fillRect(78, 78, w - 156, h - 156);
    g.fillStyle = '#efe8d6'; g.fillRect(84, 84, w - 168, h - 168);                          // the cream field
    for (const [x, y] of [[74, 74], [w - 74, 74], [74, h - 74], [w - 74, h - 74]]) { g.fillStyle = GD; g.beginPath(); g.arc(x, y, 20, 0, PI * 2); g.fill(); g.fillStyle = B; g.beginPath(); g.arc(x, y, 14, 0, PI * 2); g.fill(); g.fillStyle = GD; g.beginPath(); g.arc(x, y, 5, 0, PI * 2); g.fill(); }
    const cx = w / 2, cy = h / 2;                                                           // the rosette round the chandelier
    g.fillStyle = '#e4dcc6'; g.beginPath(); g.arc(cx, cy, 104, 0, PI * 2); g.fill();
    for (let i = 0; i < 28; i++) { const a = i / 28 * PI * 2; g.fillStyle = i % 2 ? '#b38a3a' : '#d8b65e'; g.beginPath(); g.ellipse(cx + Math.cos(a) * 86, cy + Math.sin(a) * 86, 15, 7, a, 0, PI * 2); g.fill(); }
    g.strokeStyle = GD; g.lineWidth = 5; g.beginPath(); g.arc(cx, cy, 70, 0, PI * 2); g.stroke(); g.beginPath(); g.arc(cx, cy, 104, 0, PI * 2); g.stroke();
    g.fillStyle = '#f5efe0'; g.beginPath(); g.arc(cx, cy, 64, 0, PI * 2); g.fill();
    for (let i = 0; i < 12; i++) { const a = i / 12 * PI * 2; g.fillStyle = '#c9a24a'; g.beginPath(); g.ellipse(cx + Math.cos(a) * 36, cy + Math.sin(a) * 36, 16, 6, a, 0, PI * 2); g.fill(); }
    g.fillStyle = GD; g.beginPath(); g.arc(cx, cy, 14, 0, PI * 2); g.fill();
  });
  A.scroll = cell(256, 192, (g, w, h) => {
    g.clearRect(0, 0, w, h); g.strokeStyle = '#141312'; g.fillStyle = '#141312'; g.lineCap = 'round';
    g.lineWidth = 9; g.beginPath(); g.moveTo(0, 8); g.lineTo(w, 8); g.moveTo(0, h - 8); g.lineTo(w, h - 8); g.moveTo(5, 0); g.lineTo(5, h); g.moveTo(w - 5, 0); g.lineTo(w - 5, h); g.stroke();
    g.lineWidth = 6;
    const C2 = (x, y, r, a0, a1, ccw) => { g.beginPath(); g.arc(x, y, r, a0, a1, ccw); g.stroke(); };
    for (const sx of [1, -1]) {                                                               // back-to-back C-scrolls with curled ends
      const X = (x) => w / 2 + sx * x;
      C2(X(52), 62, 40, sx > 0 ? PI * 0.5 : PI * 0.5, sx > 0 ? PI * 2.1 : PI * 0.9, sx < 0); C2(X(52), 62, 16, 0, PI * 2);
      C2(X(52), 132, 40, sx > 0 ? -PI * 0.1 : PI * 1.1, sx > 0 ? PI * 1.5 : PI * 1.5, sx < 0); C2(X(52), 132, 16, 0, PI * 2);
      g.beginPath(); g.moveTo(X(4), 97); g.quadraticCurveTo(X(30), 70, X(14), 40); g.stroke();
      g.beginPath(); g.moveTo(X(4), 97); g.quadraticCurveTo(X(30), 124, X(14), 154); g.stroke();
      for (const [x, y] of [[100, 30], [100, 162], [112, 97]]) { g.beginPath(); g.ellipse(X(x), y, 11, 5, sx * 0.6, 0, PI * 2); g.fill(); }
    }
    g.beginPath(); g.arc(w / 2, 97, 10, 0, PI * 2); g.fill();
  });
  A.murals = { polar: mural('polar'), cel: mural('cel'), east: mural('east'), west: mural('west') };
  // stained-glass printer's marks (stylised: emblem in a roundel of leaded amber and ruby glass) and watermark squares
  A.marks = [0, 1, 2, 3, 4, 5].map(k => cell(160, 160, (g, w, h) => {
    const cx = w / 2, cy = h / 2;
    g.fillStyle = '#e9e2c4'; g.fillRect(0, 0, w, h);
    g.fillStyle = ['#a8322a', '#2d4f88', '#7a6a2a', '#2f6b48', '#8a3a6a', '#b0702a'][k]; g.beginPath(); g.arc(cx, cy, 70, 0, PI * 2); g.fill();
    g.fillStyle = '#f0d27a'; g.beginPath(); g.arc(cx, cy, 52, 0, PI * 2); g.fill();
    g.fillStyle = '#3b2a1a'; g.strokeStyle = '#3b2a1a'; g.lineWidth = 6;
    if (k === 0) { g.beginPath(); g.moveTo(cx, cy - 38); g.lineTo(cx, cy + 34); g.stroke(); g.beginPath(); g.arc(cx, cy + 10, 26, 0.2, PI - 0.2); g.stroke(); g.beginPath(); g.moveTo(cx - 14, cy - 28); g.lineTo(cx + 14, cy - 28); g.stroke(); }
    else if (k === 1) { g.beginPath(); g.arc(cx, cy + 10, 22, 0, PI * 2); g.stroke(); g.beginPath(); g.moveTo(cx, cy - 12); g.lineTo(cx, cy - 40); g.moveTo(cx - 12, cy - 30); g.lineTo(cx + 12, cy - 30); g.stroke(); }
    else if (k === 2) { g.beginPath(); g.moveTo(cx - 30, cy - 30); g.lineTo(cx + 30, cy - 30); g.lineTo(cx + 26, cy + 10); g.lineTo(cx, cy + 36); g.lineTo(cx - 26, cy + 10); g.closePath(); g.stroke(); g.beginPath(); g.moveTo(cx, cy - 30); g.lineTo(cx, cy + 36); g.stroke(); }
    else if (k === 3) { g.beginPath(); g.moveTo(cx, cy + 38); g.lineTo(cx, cy - 6); g.stroke(); for (const a of [-1, 0, 1]) { g.beginPath(); g.arc(cx + a * 18, cy - 16 - (a ? 0 : 8), 14, 0, PI * 2); g.fill(); } }
    else if (k === 4) { g.beginPath(); g.moveTo(cx - 24, cy + 30); g.lineTo(cx - 24, cy - 20); g.lineTo(cx, cy - 36); g.lineTo(cx + 24, cy - 20); g.lineTo(cx + 24, cy + 30); g.stroke(); g.beginPath(); g.arc(cx, cy, 10, 0, PI * 2); g.fill(); }
    else { g.beginPath(); for (let i = 0; i < 5; i++) { const a = -PI / 2 + i * PI * 4 / 5; g.lineTo(cx + Math.cos(a) * 34, cy + Math.sin(a) * 34); } g.closePath(); g.stroke(); }
    g.strokeStyle = 'rgba(40,30,20,0.85)'; g.lineWidth = 3;
    for (const r of [52, 70]) { g.beginPath(); g.arc(cx, cy, r, 0, PI * 2); g.stroke(); }
    for (let i = 0; i < 12; i++) { const a = i / 12 * PI * 2; g.beginPath(); g.moveTo(cx + Math.cos(a) * 52, cy + Math.sin(a) * 52); g.lineTo(cx + Math.cos(a) * 70, cy + Math.sin(a) * 70); g.stroke(); }
    g.lineWidth = 2; g.strokeRect(4, 4, w - 8, h - 8);
  }));
  A.water = cell(64, 64, (g, w, h) => { g.fillStyle = '#d9c890'; g.fillRect(0, 0, w, h); g.strokeStyle = '#3b2a1a'; g.lineWidth = 3; g.strokeRect(3, 3, w - 6, h - 6); g.fillStyle = '#9a3a2a'; g.beginPath(); g.arc(w / 2, h / 2, 13, 0, PI * 2); g.fill(); g.fillStyle = '#e9e2c4'; g.beginPath(); g.arc(w / 2, h / 2, 6, 0, PI * 2); g.fill(); });
  // framed sepia prints for the hallway, exhibit cases, the lecture room's chalkboard
  A.prints = [0, 1, 2, 3].map(k => cell(128, 100, (g, w, h) => {
    const r = seeded(211 + k * 17); g.fillStyle = '#efe6d0'; g.fillRect(0, 0, w, h); g.fillStyle = '#b9a07a'; g.fillRect(12, 12, w - 24, h - 24);
    g.fillStyle = '#7a6448'; for (let i = 0; i < 5; i++) g.fillRect(14 + r() * (w - 50), 30 + r() * (h - 50), 10 + r() * 30, 8 + r() * 26);
    g.fillStyle = '#d9cbb0'; g.fillRect(12, 12, w - 24, (h - 24) * 0.4);
  }));
  A.marshall = cell(768, 160, (g, w, h) => {
    g.fillStyle = '#b39a5c'; g.fillRect(0, 0, w, h); const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(255,240,200,0.18)'); gr.addColorStop(1, 'rgba(60,40,10,0.18)'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    T(g, 'Charles & Millicent Marshall', w / 2, 62, 58, '#5e4818', 500, 'center', SERIF, w - 40);
    g.save(); g.font = '600 34px ' + SERIF; g.fillStyle = '#5e4818'; g.textAlign = 'center'; g.textBaseline = 'middle'; if ('letterSpacing' in g) g.letterSpacing = '9px'; g.fillText('LIBRARY GALLERY', w / 2, 122); g.restore();
  });
  A.sshel = cell(512, 64, (g, w, h) => { g.fillStyle = '#f2f0ea'; g.fillRect(0, 0, w, h); g.strokeStyle = '#b8b2a6'; g.lineWidth = 2; g.strokeRect(1, 1, w - 2, h - 2); T(g, 'SOCIAL SCIENCES, HEALTH, AND EDUCATION', w / 2, h / 2 + 1, 27, '#26231f', 600, 'center', SERIF, w - 30); });
  A.exhibit = cell(256, 128, (g, w, h) => {
    const r = seeded(77); g.fillStyle = '#2b2620'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 6; i++) { const x = 10 + i * 41, y = 18 + r() * 30; g.fillStyle = ['#e8dfc8', '#d9c9a0', '#efe6cf'][i % 3]; g.fillRect(x, y, 32, 44 + r() * 30); g.fillStyle = '#6c1d1d'; if (i % 2) g.fillRect(x, y, 32, 8); g.fillStyle = '#5a5040'; for (let l = 0; l < 5; l++) g.fillRect(x + 4, y + 14 + l * 7, 24 - r() * 8, 2); }
    g.fillStyle = '#efe6cf'; for (let i = 0; i < 3; i++) g.fillRect(20 + i * 80, h - 20, 50, 10);
  });
  A.chalk = cell(256, 96, (g, w, h) => { g.fillStyle = '#2e3d33'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(230,230,220,0.12)'; for (let i = 0; i < 9; i++) g.fillRect(10 + i * 27, 20 + (i % 3) * 18, 40, 10); });
  A.stack = cell(64, 64, (g, w, h) => { g.fillStyle = '#e4e0d6'; g.fillRect(0, 0, w, h); g.fillStyle = '#c9c3b6'; g.fillRect(0, 0, w, 6); });
  // the Main Stacks: a flag on every range end with its Dewey span (the library still shelves by Dewey), the gate sign,
  // the two halves; the microfilm corner; the treasures window; the reading room's stanchion
  const DEWEY = [
    ['000-099', 'Computing & General'], ['100-149', 'Philosophy'], ['150-199', 'Psychology'], ['200-299', 'Religion'], ['300-329', 'Social Sciences'], ['330-339', 'Economics'],
    ['340-369', 'Law & Society'], ['370-379', 'Education'], ['380-399', 'Commerce'], ['400-449', 'Language'], ['450-499', 'Languages'],
    ['500-509', 'Science'], ['510-519', 'Mathematics'], ['520-559', 'Stars & Earth'], ['560-599', 'Life Sciences'], ['600-629', 'Engineering'], ['630-639', 'Agriculture'],
    ['640-699', 'Home & Business'], ['700-779', 'The Arts'], ['780-799', 'Music & Sports'], ['800-899', 'Literature'], ['900-999', 'History'],
  ];
  A.flags = DEWEY.map(([span, subj], k) => cell(192, 96, (g, w, h) => {
    g.fillStyle = '#f3efe2'; g.fillRect(0, 0, w, h); g.fillStyle = k < 11 ? '#13294b' : '#b5441c'; g.fillRect(0, 0, w, 14);
    T(g, span.replace('-', '–'), w / 2, 48, 42, '#1d1a16', 800, 'center', F, w - 16); T(g, subj.toUpperCase(), w / 2, 81, 17, '#4a4438', 700, 'center', F, w - 14);
  }));
  const bronze = (w, h, a, b, pa = 44, pb = 22) => cell(w, h, (g) => {
    g.fillStyle = '#2e2922'; g.fillRect(0, 0, w, h); g.strokeStyle = '#9a8660'; g.lineWidth = 3; g.strokeRect(5, 5, w - 10, h - 10);
    T(g, a, w / 2, b ? h * 0.4 : h / 2 + 1, pa, '#eee4cb', 700, 'center', SERIF, w - 30); if (b) T(g, b, w / 2, h * 0.76, pb, '#c9b88a', 500, 'center', SERIF, w - 30);
  });
  A.stacksSign = bronze(512, 96, 'MAIN STACKS', 'Deck 5  ·  take a call slip at the gate', 46, 20);
  A.half = [bronze(256, 96, '000 – 499', 'this side', 44, 20), bronze(256, 96, '500 – 999', 'this side', 44, 20)];
  A.film = bronze(384, 96, 'MICROFILM', 'The Daily Illini, reel by reel', 42, 20);
  A.rare = bronze(640, 80, 'TREASURES OF THE RARE BOOK & MANUSCRIPT LIBRARY', '', 30);
  A.quiet = bronze(256, 128, 'QUIET PLEASE', 'Room 200', 34, 24);
  packAtlas();
  const plq =(num, x, y, z, ry) => { const c = PLQ.get(num); if (c) panel(SIGN, c, x, y, z, 0.3, 0.107, ry); };
  const exitSign = (x, y, z, ry) => { ik.box('plastic', x - 0.17, y - 0.08, z - 0.17, x + 0.17, y + 0.08, z + 0.17, { color: '#e9e6df' }); const c = Math.cos(ry), s = Math.sin(ry); panel(GLOW, A.exit, x + s * 0.175, y, z + c * 0.175, 0.3, 0.11, ry, hc('#ffffff', 1.6)); };

  // ------------------------------------------------------------------ doors
  const NRM = { N: [0, -1], S: [0, 1], E: [1, 0], W: [-1, 0] };
  // a closed door seen from side f ('N' faces -z ...), set on the wall face (off from the wall line), with its plaque
  const door = (x, z, f, o = {}) => {
    const [nx, nz] = NRM[f], ry = Math.atan2(nx, nz), tx = Math.cos(ry), tz = -Math.sin(ry);
    const y = o.y ?? 0, w = o.w ?? 1.0, h = o.h ?? 2.3, off = o.off ?? 0.15, cx = x + nx * off, cz = z + nz * off;
    obox('wood', cx, cz, w + 0.26, 0.06, y, y + h + 0.13, ry, o.frame || C.oakD);
    const nl = o.double ? 2 : 1, lw = w / nl;
    for (let i = 0; i < nl; i++) {
      const u = -w / 2 + lw * (i + 0.5), lx = cx + tx * u + nx * 0.035, lz = cz + tz * u + nz * 0.035;
      if (o.glass) {
        obox('wood', lx, lz, lw - 0.02, 0.04, y, y + h, ry, o.leaf || C.oak);
        obox('glass', lx + nx * 0.025, lz + nz * 0.025, lw - 0.24, 0.01, y + 0.9, y + h - 0.15, ry);
      } else if (o.steel) {
        obox('steel', lx, lz, lw - 0.02, 0.04, y, y + h, ry, '#b9bcbd');
      } else {
        obox('wood', lx, lz, lw - 0.02, 0.04, y, y + h, ry, o.leaf || C.oak);
        for (const [a, b] of [[0.2, 0.95], [1.1, h - 0.2]]) obox('wood', lx + nx * 0.022, lz + nz * 0.022, lw - 0.26, 0.012, y + a, y + b, ry, C.oakD);
      }
      if (!o.steel) { const kx = lx + tx * (nl === 2 ? (i ? -1 : 1) * (lw / 2 - 0.1) : lw / 2 - 0.12) + nx * 0.03, kz = lz + tz * (nl === 2 ? (i ? -1 : 1) * (lw / 2 - 0.1) : lw / 2 - 0.12) + nz * 0.03; ik.box(BRASS, kx - 0.025, y + 1.0, kz - 0.025, kx + 0.025, y + 1.06, kz + 0.025); }
    }
    if (o.stone) obox('marble', cx, cz, w + 0.4, 0.08, y + h + 0.13, y + h + 0.9, ry, C.stone);
    const px = cx + tx * (w / 2 + 0.36) + nx * 0.02, pz = cz + tz * (w / 2 + 0.36) + nz * 0.02;
    if (o.num) plq(o.num, px, y + 1.55, pz, ry);
    if (o.sign) panel(SIGN, o.sign, px, y + 1.6, pz, 0.16, 0.2, ry);
  };
  // jambs and head of an open doorway through a wall (ax: the wall runs along 'x' or 'z' at c), both faces
  const casing = (ax, c, u, w, y, h, t = 0.3, color = C.oakD) => {
    for (const s of [-1, 1]) {
      const u0 = u + s * w / 2, u1 = u0 + s * 0.12;
      if (ax === 'x') { ik.box('wood', Math.min(u0, u1), y, c - t / 2 - 0.03, Math.max(u0, u1), y + h, c + t / 2 + 0.03, { color }); }
      else ik.box('wood', c - t / 2 - 0.03, y, Math.min(u0, u1), c + t / 2 + 0.03, y + h, Math.max(u0, u1), { color });
    }
    if (ax === 'x') ik.box('wood', u - w / 2 - 0.12, y + h, c - t / 2 - 0.03, u + w / 2 + 0.12, y + h + 0.16, c + t / 2 + 0.03, { color });
    else ik.box('wood', c - t / 2 - 0.03, y + h, u - w / 2 - 0.12, c + t / 2 + 0.03, y + h + 0.16, u + w / 2 + 0.12, { color });
  };
  // a door leaf swung open against a reveal (pivot at hinge (hx, hz), leaf along (dx, dz))
  const openLeaf = (hx, hz, dx, dz, y, w, h, o = {}) => {
    const L = Math.hypot(dx, dz), ux = dx / L, uz = dz / L, ry = Math.atan2(-uz, ux), cx = hx + ux * w / 2, cz = hz + uz * w / 2;
    obox('wood', cx, cz, w, 0.05, y, y + h, ry, o.color || C.oak);
    if (o.glass) obox('glass', cx, cz, w - 0.22, 0.06, y + 0.35, y + h - 0.15, ry);
  };

  // ------------------------------------------------------------------ book-lined walls
  const spineRow = (ax, c, s, u0, u1, y0, y1, k) => {
    const L = u1 - u0; if (L < 0.1) return;
    k = Math.abs(Math.round(k)); const cc = A.spines[k % 4], f0 = (k * 0.137) % 0.4, f1 = Math.min(1, f0 + L / 1.4);
    const [x, z] = at(ax, c, s, (u0 + u1) / 2, 0); const ry = ryOf(ax, s);
    panel(SIGN, sub(cc, f0, f1), x, (y0 + y1) / 2, z, L, y1 - y0, ry);
  };
  const cases = (ax, c, s, u0, u1, y, h = 2.3, n = 6, d = 0.42) => {
    const L = u1 - u0; if (L < 0.5) return;
    wb('wood', ax, c, s, u0, u1, 0, 0.03, y, y + h, C.oakD);
    wb('wood', ax, c, s, u0 - 0.02, u1 + 0.02, 0, d + 0.04, y + h - 0.06, y + h, C.oak);
    wb('wood', ax, c, s, u0, u1, 0, d + 0.02, y, y + 0.12, C.oakD);
    const nu = Math.max(1, Math.round(L / 1.0)), uw = L / nu, sh = (h - 0.18) / n;
    for (let i = 0; i <= nu; i++) { const u = u0 + i * uw; wb('wood', ax, c, s, u - 0.025, u + 0.025, 0, d, y + 0.12, y + h - 0.06, C.oak); }
    for (let k = 0; k < n; k++) {
      const yy = y + 0.12 + k * sh;
      if (k) wb('wood', ax, c, s, u0, u1, 0, d, yy - 0.025, yy, C.oak);
      for (let i = 0; i < nu; i++) spineRow(ax, c + s * 0.06, s, u0 + i * uw + 0.03, u0 + (i + 1) * uw - 0.03, yy, yy + sh * 0.88, i * 7 + k * 3 + Math.round(u0));
    }
    const [ax0, az0] = at(ax, c, s, u0, 0), [ax1, az1] = at(ax, c, s, u1, d);
    ik.solidBox(Math.min(ax0, ax1), Math.min(az0, az1), Math.max(ax0, ax1), Math.max(az0, az1), y, y + h);
  };
  // a free-standing double-sided range (main stacks look), along x
  const range = (x0, x1, z, y, h, n = 7) => {
    ik.box('steel', x0, y, z - 0.25, x1, y + h, z + 0.25, { color: '#c8c4ba', skip: 'b' });
    const sh = (h - 0.15) / n;
    for (let k = 0; k < n; k++) for (const s of [-1, 1]) spineRow('x', z + s * 0.26, s, x0 + 0.05, x1 - 0.05, y + 0.1 + k * sh, y + 0.1 + k * sh + sh * 0.85, k * 5 + (s > 0 ? 1 : 2));
  };

  // ================================================================== LOWER LEVEL (00, y -3.9)
  const C0 = -0.45;
  const seats = [];
  {
    const y = Y0;
    // vestibule 0054A behind the north-west door, the corridor, C0014, the basement spine stub, room 66
    slab('terrazzo', -177.0, 251.4, -174.9, 258.9, y, '#bdb5a5');
    slab('terrazzo', -176.5, 259.0, -155.0, 261.65, y, '#bdb5a5');
    slab('terrazzo', -158.0, 255.15, -137.35, 259.05, y, '#bdb5a5');
    slab('terrazzo', -137.35, 251.75, -134.45, 262.45, y, '#bdb5a5');
    slab('tile', -176.5, 261.65, -155.75, 273.15, y, '#8f8a80');
    for (const r of [[-176.5, 251.4, -174.9, 258.9], [-176.5, 258.9, -155.0, 261.65], [-158.0, 255.15, -137.35, 259.05], [-137.35, 251.75, -134.45, 262.45], [-176.5, 261.65, -155.75, 273.15]]) ceil(...r, C0, '#ecebe6');
    // outer west wall: the north-west door, a window, room 66's high windows
    wallZ(-176.75, 247.15, 273.3, y, 0, [{ c: 255.9, w: 1.1, h: 2.45 }, { c: 253.0, w: 1.0, s: 1.4, h: 2.6 }, { c: 264.5, w: 1.3, s: 2.1, h: 3.0 }, { c: 269.5, w: 1.3, s: 2.1, h: 3.0 }], { t: 0.5 });
    wallZ(-174.75, 251.35, 258.95, y, 0);
    wallX(251.35, -176.5, -171.35, y, 0, [{ c: -175.7, w: 1.0 }]);
    wallX(258.95, -176.5, -158.0, y, 0, [{ c: -175.7, w: 1.0 }]);
    wallZ(-158.05, 255.05, 258.95, y, 0);
    wallX(255.15, -158.0, -137.35, y, 0);
    wallX(261.65, -176.5, -155.75, y, 0, [{ c: -175.5, w: 1.0 }, { c: -157.6, w: 1.7, h: 2.3 }]);
    wallZ(-154.95, 259.0, 261.65, y, 0);
    wallX(259.05, -154.95, -137.35, y, 0);
    wallZ(-137.35, 251.65, 255.15, y, 0); wallZ(-137.35, 259.05, 262.55, y, 0);
    wallZ(-134.45, 251.65, 262.55, y, 0);
    wallX(251.75, -137.35, -134.45, y, 0); wallX(262.45, -137.35, -134.45, y, 0);
    wallX(273.15, -176.5, -155.75, y, 0); wallZ(-155.75, 261.65, 273.15, y, 0);
    // the north-west door from inside: a single glazed door with a transom, an exit sign
    ik.box('metal', -176.55, y + 2.45, 255.3, -176.45, y + 2.6, 256.5, { color: '#5b5f63' });
    face(DAY, [[-176.98, y, 256.45], [-176.98, y, 255.35], [-176.98, y + 2.45, 255.35], [-176.98, y + 2.45, 256.45]], [1, 0, 0]);
    openLeaf(-176.55, 256.45, 0.7, 0.0, y, 0.95, 2.4, { glass: true });
    ik.solidBox(-177.4, 254.9, -177.05, 256.9, y, 0);
    exitSign(-176.3, y + 2.75, 255.9, PI / 2);
    for (const [x, z] of [[-175.7, 255.2], [-166, 260.3], [-150, 257.1], [-135.9, 257]]) panelLight(x, C0, z, 0.6, 1.2, 2.4);
    // closed doors along the corridor
    casing('x', 251.35, -175.7, 1.0, y, 2.3); door(-169.6, 258.95, 'S', { y, num: '52' }); door(-166.2, 258.95, 'S', { y, sign: A.allg });
    door(-156.4, 255.15, 'S', { y, num: '44' }); door(-150.5, 255.15, 'S', { y, num: '26' }); door(-146.1, 255.15, 'S', { y, double: true, w: 1.6, glass: true });
    door(-151.6, 259.05, 'N', { y, sign: A.men }); door(-147.6, 259.05, 'N', { y, sign: A.women });
    door(-154.95, 260.3, 'W', { y, steel: true, w: 1.1 }); door(-135.9, 251.75, 'S', { y, double: true, w: 1.6 }); door(-135.9, 262.45, 'N', { y, double: true, w: 1.6 });
    // room 66: rows of tablet-arm seats facing the chalkboard and screen on the east wall
    ik.box('wood', -158.2, y, 262.0, -155.9, y + 0.2, 272.8, { color: C.oakT }); ik.floorZone(R4(-158.2, 262.0, -155.9, 272.8), y + 0.2);
    panel(SIGN, A.chalk, -155.92, y + 1.6, 264.5, 4.0, 1.25, -PI / 2); ik.box('wood', -156.0, y + 0.95, 262.4, -155.9, y + 1.0, 266.6, { color: C.oakD });
    ik.box('matte', -155.95, y + 1.0, 267.4, -155.9, y + 2.9, 271.6, { color: '#f4f4f0' });
    ik.counter(-157.2, 268.0, 1.0, PI / 2, { y: y + 0.2, top: 'wood', topColor: C.oakT, register: false, d: 0.55 });
    for (let i = 0; i < 14; i++) {
      const x = -174.6 + i * 1.0; if (x > -159.2) break;
      for (let j = 0; j < 15; j++) {
        const z = 262.8 + j * 0.62; if (j === 7) continue;
        ik.box('plastic', x - 0.21, y + 0.42, z - 0.21, x + 0.21, y + 0.47, z + 0.21, { color: '#2c3440' });
        ik.box('plastic', x - 0.26, y + 0.47, z - 0.21, x - 0.22, y + 0.9, z + 0.21, { color: '#2c3440' });
        ik.box('wood', x + 0.05, y + 0.68, z + 0.06, x + 0.38, y + 0.7, z + 0.28, { color: C.oakT });
        ik.box('metal', x - 0.03, y, z - 0.03, x + 0.03, y + 0.42, z + 0.03, { color: '#444', skip: 'tb' });
      }
      ik.solidBox(x - 0.27, 262.55, x + 0.4, 266.95, y, y + 0.9); ik.solidBox(x - 0.27, 267.75, x + 0.4, 272.4, y, y + 0.9);
    }
    for (const [x, z] of [[-170, 264.5], [-170, 270.5], [-162, 264.5], [-162, 270.5]]) panelLight(x, C0, z, 1.2, 0.6, 2.6);
    ik.spot('library-room-66', -160.0, 267.4, 'Room 66', (game) => game.hud.toast('Main Library 66', 'The lecture room in the lower level: rows of tablet-arm seats facing the chalkboard.', 4200), { y, r: 2.2 });
  }

  // ------------------------------------------------------------------ STAIR2 (north-west), lower level to the first floor
  {
    const y = Y0;
    slab('terrazzo', -176.5, 247.4, -175.2, 251.35, y, '#bdb5a5');
    ik.stairs(-175.2, 249.45, -172.6, 251.25, y, -1.95, '+x', { mat: 'terrazzo', color: '#b5ad9c', rail: false });
    ik.box('terrazzo', -172.6, -2.1, 247.4, -171.5, -1.95, 251.3, { color: '#b5ad9c' }); ik.floorZone(R4(-172.7, 247.4, -171.5, 251.3), -1.95);
    ik.stairs(-175.2, 247.45, -172.6, 249.25, -1.95, 0, '-x', { mat: 'terrazzo', color: '#b5ad9c', rail: false });
    ik.box('plaster', -175.2, y, 247.4, -172.6, -1.95, 249.3, { color: C.cream }); ik.solidBox(-175.2, 247.4, -172.6, 249.3, y, -1.95);
    iron(-175.2, 249.35, y, -172.6, 249.35, -1.95); iron(-172.6, 249.35, -1.95, -175.2, 249.35, 0);
    slab('terrazzo', -176.5, 247.4, -175.2, 249.35, 0, '#bdb5a5');
    slab('terrazzo', -176.5, 249.35, -173.8, 251.35, 0, '#bdb5a5');
    ceil(-176.5, 249.35, -173.8, 251.35, -0.18, '#ecebe6');
    iron(-173.8, 249.4, 0, -173.8, 251.25, 0); iron(-175.2, 249.4, 0, -173.8, 249.4, 0);
    hand(-175.2, 251.2, y, -172.6, 251.2, -1.95); hand(-172.6, 247.5, -1.95, -175.2, 247.5, 0);
    wallX(247.15, -176.5, -171.35, y, 4.2); wallZ(-171.35, 247.15, 251.35, y, 4.2);
    wallZ(-176.75, 247.15, 251.35, 0, 4.2, [], { t: 0.5 });
    wallX(251.35, -176.5, -171.35, 0, 4.2, [{ c: -175.7, w: 1.0 }]);
    ceil(-176.5, 247.15, -171.35, 251.35, 4.2, '#ecebe6');
    panelLight(-173.9, 4.2, 249.3, 0.6, 1.2, 2.4);
  }

  // ================================================================== FIRST FLOOR (01, y 0)
  // ------------------------------------------------------------------ the east narthex behind the three arches
  const ARCH = [284.15, 290.9, 297.65];
  {
    slab('terrazzo2', -95.0, 282.55, -91.6, 299.45, 0, '#cbc1ae');
    for (const z of ARCH) { slab('terrazzo2', -91.6, z - 1.2, -90.75, z + 1.2, 0, '#cbc1ae', { g: 0.05 }); ik.box('matte', -94.3, 0, z - 1.0, -92.0, 0.012, z + 1.0, { color: '#3a2e26' }); }
    ceil(-95.0, 282.55, -91.6, 299.45, 4.6, C.ceil, 'paint');
    wallZ(-91.15, 282.4, 299.6, 0, 5.4, ARCH.map(c => ({ c, w: 2.4, h: 3.3 })), { t: 0.9, c: '#e2d8c4', m: STN });
    wallZ(-95.15, 282.4, 299.6, 0, 5.4, ARCH.map(c => ({ c, w: c === 290.9 ? 2.2 : 2.0, h: 3.0 })), { m: STN, c: '#e6ddcb' });
    wallX(282.55, -95.0, -91.6, 0, 5.4, [], { m: STN, c: '#e2d8c4' }); wallX(299.45, -95.0, -91.6, 0, 5.4, [], { m: STN, c: '#e2d8c4' });
    for (const z of ARCH) {
      // the outer screen: glazed double doors, sidelights, a transom and the fanlight in the arch
      for (const s of [-1, 1]) { ik.box('metal', -91.42, 0, z + s * 1.2 - 0.06, -91.18, 3.3, z + s * 1.2 + 0.06, { color: '#2d2a26' }); ik.box('glass', -91.33, 0.1, Math.min(z + s * 0.9, z + s * 1.14), -91.27, 2.5, Math.max(z + s * 0.9, z + s * 1.14)); ik.solidBox(-91.6, Math.min(z + s * 0.88, z + s * 1.2), -90.8, Math.max(z + s * 0.88, z + s * 1.2), 0, 3); }
      ik.box('metal', -91.42, 2.5, z - 1.2, -91.18, 2.62, z + 1.2, { color: '#2d2a26' });
      ik.box('glass', -91.33, 2.62, z - 1.14, -91.27, 3.3, z + 1.14);
      for (const s of [-1, 1]) openLeaf(-91.5, z + s * 0.85, 1, 0, 0, 0.78, 2.48, { glass: true, color: '#3a3430' });
      const fan = []; for (let i = 0; i <= 12; i++) { const a = PI * i / 12; fan.push([z + Math.cos(a) * 1.2, 3.3 + Math.sin(a) * 1.2]); }
      for (let i = 0; i < 12; i++) face(WIN, [[-91.62, 3.3, z], [-91.62, fan[i][1], fan[i][0]], [-91.62, fan[i + 1][1], fan[i + 1][0]]], [-1, 0, 0]);
      for (let i = 0; i < 12; i += 2) ik.tube(IRON, [-91.64, 3.3, z], [-91.64, fan[i][1], fan[i][0]], 0.012, 4);
      for (let i = 0; i < 12; i++) face('marble', [[-91.63, fan[i][1], fan[i][0]], [-91.63, fan[i + 1][1], fan[i + 1][0]], [-91.63, 3.3 + Math.sin(PI * (i + 1) / 12) * 1.42, z + Math.cos(PI * (i + 1) / 12) * 1.42], [-91.63, 3.3 + Math.sin(PI * i / 12) * 1.42, z + Math.cos(PI * i / 12) * 1.42]], [-1, 0, 0], C.stone);
      // daylight beyond, and the edge of the world
      face(DAY, [[-90.62, 0, z + 1.3], [-90.62, 0, z - 1.3], [-90.62, 4.6, z - 1.3], [-90.62, 4.6, z + 1.3]], [-1, 0, 0]);
      ik.solidBox(-90.6, z - 1.5, -90.2, z + 1.5, 0, 4);
      // inner doors: oak and glass, open into the gallery
      const w = z === 290.9 ? 2.2 : 2.0;
      casing('z', -95.15, z, w, 0, 3.0);
      for (const s of [-1, 1]) openLeaf(-95.32, z + s * (w / 2 - 0.04), -1, 0, 0, w / 2 - 0.04, 2.95, { glass: true });
      exitSign(-91.85, 2.92, z, -PI / 2);
      ik.geo(BRASS, new THREE.CylinderGeometry(0.16, 0.12, 0.42, 8, 1, true), -93.3, 3.75, z);
      ik.geo('glow', new THREE.SphereGeometry(0.1, 10, 6), -93.3, 3.75, z, { color: hc('#ffd9a0', 3.2) });
      ik.tube(BRASS, [-93.3, 4.6, z], [-93.3, 3.96, z], 0.012, 4);
    }
  }
  // ------------------------------------------------------------------ Marshall Gallery (C0110)
  {
    const G = [[-105.45, 282.4], [-95.15, 282.4], [-95.15, 299.5], [-105.45, 299.5], [-105.45, 294.55], [-108.55, 294.55], [-108.55, 284.75], [-105.45, 284.75]];
    polyFill('terrazzo2', G, 0, '#ebe5d9'); ik.floorZone(grow(G, 0.15), 0);
    polyFill('ceiling', G, 5.0, '#f1ebdd', true); ik.ceilZone(G, 5.0);
    wallX(282.25, -105.6, -95.0, 0, 5.4, [], { m: STN, c: '#e6ddcb' }); wallX(299.65, -105.6, -95.0, 0, 5.4, [], { m: STN, c: '#e6ddcb' });
    wallZ(-105.45, 282.25, 284.9, 0, 5.4, [], { m: STN, c: '#e6ddcb' }); wallZ(-105.45, 294.4, 299.65, 0, 5.4, [], { m: STN, c: '#e6ddcb' });
    wallX(284.75, -108.7, -105.45, 0, 5.4, [], { m: STN, c: '#e6ddcb' }); wallX(294.55, -108.7, -105.45, 0, 5.4, [], { m: STN, c: '#e6ddcb' });
    const GW = [{ c: 288.4, w: 1.4, h: 3.0 }, { c: 290.9, w: 1.4, h: 3.0 }, { c: 293.4, w: 1.4, h: 3.0 }];
    wallZ(-108.55, 284.75, 294.55, 0, 5.4, GW, { m: STN, c: '#e6ddcb' });
    for (const o of GW) casing('z', -108.55, o.c, o.w, 0, 3.0);
    // pilasters and the cornice, the laylight
    for (const z of [282.85, 286.5, 288.75, 293.05, 295.3, 299.05]) ik.box('marble', -95.55, 0, z - 0.3, -95.3, 4.55, z + 0.3, { color: '#ece6da' });
    for (const z of [283.6, 298.3]) ik.box('marble', -105.3, 0, z - 0.3, -105.05, 4.55, z + 0.3, { color: '#ece6da' });
    for (const x of [-103.1, -100.3, -96.2]) for (const [z, s] of [[282.4, 1], [299.5, -1]]) ik.box('marble', x - 0.32, 0, Math.min(z, z + s * 0.2), x + 0.32, 4.55, Math.max(z, z + s * 0.2), { color: '#ece6da' });
    for (const [x0, z0, x1, z1] of [[-105.3, 282.4, -95.3, 282.75], [-105.3, 299.15, -95.3, 299.5], [-95.5, 282.4, -95.15, 299.5], [-105.45, 282.4, -105.1, 299.5]]) ik.box('marble', x0, 4.55, z0, x1, 5.0, z1, { color: '#e9e2d4' });
    for (let i = 0; i < 2; i++) for (let j = 0; j < 4; j++) panelLight(-101.45 + i * 2.3, 4.99, 287.0 + j * 2.6, 2.1, 2.4, 1.35);
    for (const x of [-102.6, -100.3, -98.0]) ik.box('paint', x - 0.07, 4.9, 285.7, x + 0.07, 5.0, 296.1, { color: '#cdbf9f' });
    for (let j = 0; j <= 4; j++) ik.box('paint', -102.6, 4.9, 285.7 + j * 2.6 - 0.07, -98.0, 5.0, 285.7 + j * 2.6 + 0.07, { color: '#cdbf9f' });
    for (const [x0, z0, x1, z1] of [[-104.6, 284.3, -96.0, 285.0], [-104.6, 296.8, -96.0, 297.5], [-104.6, 285.0, -103.9, 296.8], [-96.7, 285.0, -96.0, 296.8]]) ik.box('plaster', x0, 4.62, z0, x1, 5.0, z1, { color: '#ece5d6' });
    chand(-100.3, 5.0, 286.4, 3.7); chand(-100.3, 5.0, 295.4, 3.7);
    // doors to 100 and 101: oak, with a stone panel over; the lift and 103
    door(-98.25, 282.25, 'S', { double: true, w: 1.7, h: 2.8, stone: true, num: '100' });
    door(-98.25, 299.65, 'N', { double: true, w: 1.7, h: 2.8, stone: true, num: '101' });
    door(-107.0, 284.75, 'S', { steel: true, w: 1.1, h: 2.2 }); door(-107.0, 294.55, 'N', { num: '103' });
    panel(SIGN, A.sshel, -98.25, 3.32, 282.47, 1.95, 0.25, 0);   // the library's sign over the north doors (photo: Commons, Lockers 2021)
    panel(SIGN, A.marshall, -108.8, 3.95, 290.9, 2.9, 0.6, -PI / 2);   // and the gallery's name over its screen, seen from the stair hall
    // six presidents in gold frames
    const portrait = (k, x, z, ry) => {
      const c = Math.cos(ry), s = Math.sin(ry);
      obox(BRASS, x, z, 1.1, 0.08, 1.8, 3.3, ry, C.gold);
      panel(SIGN, A.portraits[k], x + s * 0.045, 2.55, z + c * 0.045, 0.88, 1.2, ry);
    };
    portrait(0, -104.4, 282.44, 0); portrait(1, -101.7, 282.44, 0);
    portrait(2, -104.4, 299.46, PI); portrait(3, -101.7, 299.46, PI);
    portrait(4, -95.34, 287.62, -PI / 2); portrait(5, -95.34, 294.18, -PI / 2);
    // display cases and benches
    for (const z of [287.2]) {
      ik.box('wood', -101.3, 0, z - 0.4, -99.3, 0.85, z + 0.4, { color: C.oakD });
      ik.quad(SIGN, [-101.25, 0.86, z - 0.36], [-101.25, 0.86, z + 0.36], [-99.35, 0.86, z + 0.36], [-99.35, 0.86, z - 0.36], null, (() => { const U = [[A.exhibit.u0, A.exhibit.v1], [A.exhibit.u0, A.exhibit.v0], [A.exhibit.u1, A.exhibit.v0], [A.exhibit.u1, A.exhibit.v1]]; let k = 0; return () => U[k++]; })());
      ik.box('glass', -101.3, 0.86, z - 0.4, -99.3, 1.25, z + 0.4);
      ik.solidBox(-101.3, z - 0.4, -99.3, z + 0.4, 0, 1.25);
    }
    // a bank of oak lockers in the middle of the floor, as now
    {
      const x0 = -101.6, x1 = -99.0, z0 = 293.9, z1 = 295.0, h = 1.62, L = '#4a2a24';
      ik.box('wood', x0, 0, z0, x1, h, z1, { color: L }); ik.solidBox(x0, z0, x1, z1, 0, h);
      for (const zz of [z0 - 0.006, z1 + 0.006]) {
        for (let i = 1; i < 6; i++) ik.box('wood', x0 + i * (x1 - x0) / 6 - 0.008, 0.1, zz - 0.004, x0 + i * (x1 - x0) / 6 + 0.008, h - 0.05, zz + 0.004, { color: '#2a1714' });
        ik.box('wood', x0, h / 2 + 0.02, zz - 0.004, x1, h / 2 + 0.04, zz + 0.004, { color: '#2a1714' });
        for (let i = 0; i < 6; i++) for (const y of [0.62, 1.42]) ik.box(BRASS, x0 + (i + 0.82) * (x1 - x0) / 6 - 0.02, y, zz - 0.012, x0 + (i + 0.82) * (x1 - x0) / 6 + 0.02, y + 0.09, zz + 0.012);
      }
    }
    for (const z of [289.6, 292.2]) { ik.box('leather', -101.4, 0.36, z - 0.28, -99.2, 0.46, z + 0.28, { color: '#4a3326' }); ik.box('wood', -101.3, 0, z - 0.22, -99.3, 0.36, z + 0.22, { color: C.oakD }); ik.solidBox(-101.4, z - 0.28, -99.2, z + 0.28, 0, 0.5); }
    ik.spot('library-marshall-gallery', -100.3, 290.9, 'Marshall Gallery', (game) => game.hud.toast('Marshall Gallery', 'The east foyer, named for Charles and Millicent Marshall: stone walls, brass chandeliers, portraits in gold frames.', 5200), { r: 2.4 });
  }
  // ------------------------------------------------------------------ the twin grand stairs (STAIR4 north, STAIR3 south) and the landing hall
  {
    // the hall between the stairs, under 200B
    slab('marble', -115.85, 287.0, -108.55, 294.8, 0, '#e4ddd0');
    ceil(-115.85, 287.0, -108.55, 294.8, 5.0, '#efe6d0', 'paint');
    for (let i = 0; i < 3; i++) ik.box('wood', -115.85, 4.7, 288.2 + i * 2.5, -108.55, 5.0, 288.5 + i * 2.5, { color: C.goakD });
    globe(-112.2, 5.0, 290.9, 3.6, 0.28);
    for (const s of [-1, 1]) {
      const zEdge = s < 0 ? 287.0 : 294.8;              // the hall edge the flights start from
      const zL = s < 0 ? 282.3 : 299.5, zW = s < 0 ? 279.45 : 302.35, zLa = s < 0 ? 279.6 : 302.2;
      const zMid = (zL + zLa) / 2;
      // flight A against the east wall, up to the landing under the court windows; flight B back to 200B
      ik.stairs(-112.45, Math.min(zEdge, zL), -108.7, Math.max(zEdge, zL), 0, 2.7, s < 0 ? '-z' : '+z', { mat: 'marble', color: C.mauve, rail: false });
      ik.box('marble', -115.7, 2.64, Math.min(zL, zLa), -108.7, 2.7, Math.max(zL, zLa), { color: C.mauve }); ik.box('plaster', -115.7, 2.5, Math.min(zL, zLa), -108.7, 2.64, Math.max(zL, zLa), { color: '#ece4d4', skip: 't' }); ik.floorZone(R4(-115.7, Math.min(zL, zLa), -108.7, Math.max(zL, zLa)), 2.7);
      ik.stairs(-115.7, Math.min(zEdge, zL), -112.55, Math.max(zEdge, zL), 2.7, 5.4, s < 0 ? '+z' : '-z', { mat: 'marble', color: C.mauve, rail: false });
      // the space under flight B is open to the hall (head room 2.6 m)
      slab('marble', -115.7, Math.min(zEdge, zL), -112.55, Math.max(zEdge, zL), 0, '#e4ddd0', { g: 0.05 });
      ik.ceilZone(R4(-115.7, Math.min(zEdge, zL), -112.55, Math.max(zEdge, zL)), 2.55);
      ik.box('paint', -115.7, 2.42, Math.min(zEdge, zL), -112.55, 2.7, Math.max(zEdge, zL), { color: '#ece4d4', skip: 't' });
      wallX(zL + s * 0.0, -115.85, -112.5, 0, 2.5, [], { m: 'paint', c: '#8e6232', t: 0.2 });
      face('paint', [[-112.53, 2.42, zL], [-112.53, 2.42, zEdge], [-112.53, 5.42, zEdge], [-112.53, 2.72, zL]], [1, 0, 0], '#a99aa4');
      face('paint', [[-112.47, 0, zEdge], [-112.47, 0, zL], [-112.47, 2.72, zL], [-112.47, 0.19, zEdge]], [-1, 0, 0], '#a99aa4');
      // the iron balustrade between the flights, on flight B's open side and round the well at 200B
      iron(-112.5, zEdge, 0, -112.5, zL, 2.7, { ornate: true }); iron(-112.5, zL, 2.7, -112.5, zEdge, 5.4, { ornate: true });
      iron(-112.5, zEdge, 5.4, -108.55, zEdge, 5.4, { ornate: true });
      newel(-112.5, zEdge + s * 0.12, 0); newel(-112.5, zL, 2.7);
      hand(-108.85, zEdge, 0, -108.85, zL, 2.7); hand(-115.6, zL, 2.7, -115.6, zEdge, 5.4);
      // the well's walls: panelled oak, the court windows on the landing, a coffered ceiling
      wallX(zW, -115.85, -108.55, 0, 12.4, [{ c: -113.9, w: 1.25, s: 3.7, h: 8.2 }, { c: -110.6, w: 1.25, s: 3.7, h: 8.2 }], { m: 'paint', c: '#8e6232', t: 0.4 });
      // honey-oak panelling to the cornice on every wall of the well (round the two court windows)
      const zP = zW - s * 0.2;
      panelling('x', zP, -s, -115.85, -108.55, 2.7, 3.7, { pil: false });
      for (const [a0, a1] of [[-115.85, -114.55], [-113.25, -111.25], [-109.95, -108.55]]) panelling('x', zP, -s, a0, a1, 3.7, 11.9, { pil: a1 - a0 > 1.6 });
      panelling('x', zP, -s, -114.55, -113.25, 8.2, 11.9, { pil: false }); panelling('x', zP, -s, -111.25, -109.95, 8.2, 11.9, { pil: false });
      panelling('z', -115.7, 1, Math.min(zL, zW), Math.max(zL, zW), 2.7, 11.9);
      panelling('z', -108.7, -1, Math.min(zL, zW), Math.max(zL, zW), 2.7, 11.9);
      panelling('z', -108.7, -1, Math.min(zEdge, zL), Math.max(zEdge, zL), 0, 2.7, { pitch: 1.2 });
      panelling('z', -108.7, -1, Math.min(zEdge, zL), Math.max(zEdge, zL), 2.7, 11.9, { pitch: 1.2 });
      panelling('z', -115.7, 1, Math.min(zEdge, zL) + 0.05, Math.max(zEdge, zL) - 0.05, 5.4, 11.9, { pitch: 1.2 });
      const z0 = Math.min(zW, zEdge) + (s < 0 ? 0.2 : 0), z1 = Math.max(zW, zEdge) - (s > 0 ? 0.2 : 0);
      ceil(-115.7, z0, -108.7, z1, 12.4, '#efe6d0', 'paint');
      ik.box('paint', -115.7, 11.95, z0, -108.7, 12.4, z0 + 0.45, { color: C.blue }); ik.box('paint', -115.7, 11.95, z1 - 0.45, -108.7, 12.4, z1, { color: C.blue });
      ik.box('paint', -115.7, 11.95, z0, -115.25, 12.4, z1, { color: C.blue }); ik.box('paint', -109.15, 11.95, z0, -108.7, 12.4, z1, { color: C.blue });
      { const c2 = A.coffer; face(SIGN, [[-115.25, 12.37, z0 + 0.45], [-109.15, 12.37, z0 + 0.45], [-109.15, 12.37, z1 - 0.45], [-115.25, 12.37, z1 - 0.45]], [0, -1, 0], null, [[c2.u0, c2.v0], [c2.u1, c2.v0], [c2.u1, c2.v1], [c2.u0, c2.v1]]); }   // the blue-and-gold coffer and rosette
      ik.box('paint', -115.7, 11.75, z0, -108.7, 11.95, z0 + 0.3, { color: '#c9a24a' }); ik.box('paint', -115.7, 11.75, z1 - 0.3, -108.7, 11.95, z1, { color: '#c9a24a' });
      chand(-112.2, 12.4, (z0 + z1) / 2, 9.2, { r: 0.7, n: 10 });
      // the Four Hemispheres: two roundels on each landing's side walls
      roundel(s < 0 ? A.murals.polar : A.murals.east, -115.6, 5.75, zMid, 1.2, PI / 2);
      roundel(s < 0 ? A.murals.cel : A.murals.west, -108.8, 5.75, zMid, 1.2, -PI / 2);
    }
    // stair-hall walls: the west wall (to 0204 above), the east wall (the gallery below, the well above)
    wallZ(-115.85, 279.45, 287.45, 0, 5.4, [], { m: 'paint', c: '#8e6232' }); wallZ(-115.85, 293.35, 302.55, 0, 5.4, [], { m: 'paint', c: '#8e6232' });
    wallZ(-115.85, 279.45, 287.0, 5.4, 12.4, [], { m: 'paint', c: '#8e6232' }); wallZ(-115.85, 294.8, 302.55, 5.4, 12.4, [], { m: 'paint', c: '#8e6232' });
    wallZ(-115.85, 287.45, 293.35, 4.2, 5.4, [], { m: 'paint', c: '#8e6232' });
    wallZ(-108.55, 279.45, 284.75, 0, 5.4, [], { m: 'paint', c: '#8e6232' }); wallZ(-108.55, 294.55, 302.55, 0, 5.4, [], { m: 'paint', c: '#8e6232' });
    wallZ(-108.55, 279.45, 287.0, 5.4, 12.4, [], { m: 'paint', c: '#8e6232' }); wallZ(-108.55, 294.8, 302.55, 5.4, 12.4, [], { m: 'paint', c: '#8e6232' });
    for (const [a, b] of [[287.0, 287.68], [289.12, 290.18], [291.62, 292.68], [294.12, 294.8]]) panelling('z', -108.7, -1, a, b, 0, 4.7, { pitch: 1.3 });
    for (const z of [288.4, 290.9, 293.4]) panelling('z', -108.7, -1, z - 0.72, z + 0.72, 3.16, 4.7, { pitch: 1.44 });
    ik.spot('library-stairs', -112.1, 280.9, 'The Four Hemispheres', (game) => game.hud.toast('Grand staircase', 'Barry Faulkner painted The Four Hemispheres for the twin staircases: Polar, Celestial, Eastern and Western.', 5000), { y: 2.7, r: 2.6 });
  }
  // ------------------------------------------------------------------ the east-west hall and the North-South Hallway (C0110B)
  {
    const pend = [];
    // pale terrazzo with grey squares laid on the diagonal (photo: Commons, UIUC Library Hallway)
    const checker = (x0, z0, x1, z1, y, sz = 0.46) => {
      slab('terrazzo2', x0, z0, x1, z1, y, '#ecebe7');
      const r2 = Math.SQRT1_2, X = (p, q) => (p - q) * r2, Z = (p, q) => (p + q) * r2;
      const ps = [(x0 + z0) * r2, (x1 + z1) * r2, (x0 + z1) * r2, (x1 + z0) * r2], qs = [(z0 - x0) * r2, (z1 - x1) * r2, (z1 - x0) * r2, (z0 - x1) * r2];
      const clip = (poly, ax, v, keepLess) => { const o = []; for (let i = 0; i < poly.length; i++) { const a = poly[i], b = poly[(i + 1) % poly.length], ia = keepLess ? a[ax] <= v : a[ax] >= v, ib = keepLess ? b[ax] <= v : b[ax] >= v; if (ia) o.push(a); if (ia !== ib) { const t = (v - a[ax]) / (b[ax] - a[ax]); o.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); } } return o; };
      for (let i = Math.floor(Math.min(...ps) / sz); i <= Math.ceil(Math.max(...ps) / sz); i++) for (let j = Math.floor(Math.min(...qs) / sz); j <= Math.ceil(Math.max(...qs) / sz); j++) {
        if ((i + j) & 1) continue;
        let P = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]].map(([a, b]) => [X(a * sz, b * sz), Z(a * sz, b * sz)]);
        P = clip(P, 0, x0, false); if (P.length > 2) P = clip(P, 0, x1, true); if (P.length > 2) P = clip(P, 1, z0, false); if (P.length > 2) P = clip(P, 1, z1, true);
        if (P.length < 3) continue;
        for (let k = 1; k < P.length - 1; k++) face('terrazzo2', [[P[0][0], y + 0.004, P[0][1]], [P[k][0], y + 0.004, P[k][1]], [P[k + 1][0], y + 0.004, P[k + 1][1]]], [0, 1, 0], '#8e9194');
      }
    };
    checker(-133.0, 287.45, -115.85, 293.35, 0);
    checker(-136.75, 249.05, -132.95, 332.35, 0);
    checker(-139.25, 249.05, -136.75, 258.95, 0);
    ceil(-133.0, 287.45, -115.85, 293.35, 4.2, C.ceil, 'paint'); ceil(-136.75, 249.05, -132.95, 332.35, 4.2, C.ceil, 'paint'); ceil(-139.25, 249.05, -136.75, 258.95, 4.2, C.ceil, 'paint');
    wallX(287.45, -133.0, -115.85, 0, 5.4); wallX(293.35, -133.0, -115.85, 0, 5.4);
    dado('x', 287.6, 1, -133.0, -115.85, 0); dado('x', 293.2, -1, -133.0, -115.85, 0);
    door(-128.0, 287.45, 'S', { num: '106' }); door(-121.6, 287.45, 'S', { num: '100B' });
    door(-128.0, 293.35, 'N', { num: '111' }); door(-123.0, 293.35, 'N', { num: '109' }); door(-120.2, 293.35, 'N', { sign: A.men }); door(-117.6, 293.35, 'N', { sign: A.women });
    for (const x of [-130.0, -124.5, -119.0]) pend.push([x, 290.4]);
    // the hallway's walls: the courts through the east windows, the stacks and STAIR5 behind the west wall
    const CW = [264.4, 268.6, 272.8, 277.0, 305.0, 309.2, 313.4, 317.6].map(c => ({ c, w: 1.3, s: 0.95, h: 3.3 }));
    wallZ(-132.95, 249.05, 332.35, 0, 5.4, [{ c: 290.4, w: 5.9, h: 4.2 }, ...CW], { t: 0.35 });
    wallZ(-136.75, 258.95, 332.35, 0, 5.4);
    wallZ(-139.25, 249.05, 254.45, 0, 5.4); wallX(249.05, -139.25, -132.95, 0, 5.4, [{ c: -135.3, w: 2.0, h: 2.8 }]);
    casing('x', 249.05, -135.3, 2.0, 0, 2.8);
    for (const [a, b] of [[249.2, 287.3], [293.5, 332.2]]) dado('z', -133.12, -1, a, b, 0);
    for (const [a, b] of [[259.1, 332.2]]) dado('z', -136.6, 1, a, b, 0);
    door(-132.95, 252.6, 'W', { double: true, w: 1.6, num: '112' }); door(-132.95, 328.6, 'W', { double: true, w: 1.6, num: '123' });
    door(-136.75, 280.45, 'E', { double: true, w: 1.5, glass: true }); door(-136.75, 301.55, 'E', { double: true, w: 1.5, glass: true });
    door(-136.75, 328.6, 'E', { w: 1.0 }); door(-139.25, 251.6, 'E', { num: '128' });
    for (let z = 252.5; z < 331; z += 4.6) pend.push([-134.85, z]);
    for (const [x, z] of pend) globe(x, 4.2, z, 3.1, 0.2);
    // framed prints, display cases and benches along the hallway (as photographed)
    for (const z of [262.0, 270.5, 309.0, 317.5]) { ik.box('wood', -136.6, 0, z - 1.0, -136.0, 0.9, z + 1.0, { color: C.oakD }); ik.box('glass', -136.6, 0.9, z - 1.0, -136.0, 1.25, z + 1.0); ik.quad(SIGN, [-136.55, 0.9, z - 0.95], [-136.55, 0.9, z + 0.95], [-136.05, 0.9, z + 0.95], [-136.05, 0.9, z - 0.95], null, (() => { const c = A.exhibit, U = [[c.u0, c.v1], [c.u0, c.v0], [c.u1, c.v0], [c.u1, c.v1]]; let k = 0; return () => U[k++]; })()); ik.solidBox(-136.6, z - 1.0, -136.0, z + 1.0, 0, 1.25); }
    for (const z of [266.6, 274.8, 305.3, 313.6, 321.5]) { ik.box('wood', -133.6, 0.4, z - 0.9, -133.15, 0.46, z + 0.9, { color: C.oakT }); ik.box('wood', -133.25, 0.46, z - 0.9, -133.15, 0.95, z + 0.9, { color: C.oakT }); for (const d of [-0.8, 0.8]) ik.box('wood', -133.55, 0, z + d - 0.04, -133.2, 0.4, z + d + 0.04, { color: C.oakD }); ik.solidBox(-133.6, z - 0.9, -133.1, z + 0.9, 0, 0.6); }
    for (let i = 0; i < 12; i++) { const z = 260.2 + i * 6.0; if (z > 286 && z < 296) continue; const k = i % 4; for (const [x, ry] of [[-136.58, PI / 2], [-133.12, -PI / 2]]) { if (x > -134 && ((z > 262 && z < 279) || (z > 303 && z < 320))) continue; ik.box('wood', x - 0.03, 1.55, z - 0.42, x + 0.03, 2.25, z + 0.42, { color: '#3d2716' }); panel(SIGN, A.prints[k], x + Math.sin(ry) * 0.035, 1.9, z, 0.74, 0.58, ry); } }
    ik.spot('library-hallway', -134.85, 296.5, 'North-South Hallway', (game) => game.hud.toast('North-South Hallway', 'The first-floor hallway from Gregory Drive to the south door: checkerboard terrazzo, display cases and benches.', 4200), { r: 2.0 });
  }
  // ------------------------------------------------------------------ the Gregory Drive vestibule (C0110C) and the Gallaudet statue; the south vestibule (C0110A)
  {
    slab('terrazzo2', -137.0, 245.3, -133.6, 249.05, 0, '#c8beaa'); ceil(-137.0, 245.3, -133.6, 249.05, 3.8, C.ceil, 'paint');
    wallZ(-137.15, 245.15, 249.05, 0, 5.4); wallZ(-133.45, 245.15, 249.05, 0, 5.4);
    wallX(245.15, -137.6, -133.0, 0, 5.4, [{ c: -135.3, w: 1.8, h: 2.7 }], { t: 0.5, m: 'marble', c: C.stone });
    face(DAY, [[-134.3, 0, 244.82], [-136.3, 0, 244.82], [-136.3, 3.0, 244.82], [-134.3, 3.0, 244.82]], [0, 0, 1]); ik.solidBox(-136.5, 244.4, -134.1, 244.8, 0, 4);
    slab('terrazzo2', -136.2, 244.85, -134.4, 245.3, 0, '#c8beaa', { g: 0.05 });
    for (const s of [-1, 1]) openLeaf(-135.3 + s * 0.86, 245.42, 0, 1, 0, 0.84, 2.6, { glass: true });
    ik.box('matte', -136.4, 0, 246.0, -134.2, 0.012, 248.5, { color: '#3a2e26' }); exitSign(-135.3, 3.1, 245.45, 0);
    for (const s of [-1, 1]) openLeaf(-135.3 + s * 0.97, 249.2, 0, 1, 0, 0.95, 2.75, { glass: true });
    // Gallaudet and Alice Cogswell, the plaster model, on its plinth in the jog north of C0140
    {
      const x = -138.35, z = 251.3, yb = 1.0, W = '#3e332b', M = { preset: 'metal', rough: 0.55 };
      const TB = (a, b, r, n = 8, c = W) => { const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), L = d.length(), g = new THREE.CylinderGeometry(r, r, L, n, 1, false); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); ik.geo(c === W ? M : 'metal', g, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, { color: c }); };
      ik.box('matte', x - 0.62, 0, z - 0.72, x + 0.62, yb - 0.1, z + 0.72, { color: '#1f1d1c' }); ik.solidBox(x - 0.75, z - 0.85, x + 0.75, z + 0.85, 0, 3);
      ik.box('matte', x - 0.7, 0, z - 0.8, x + 0.7, 0.14, z + 0.8, { color: '#191817' });
      for (const [ax, az, bx, bz] of [[x + 0.95, z - 1.0, x + 0.95, z + 1.0], [x + 0.95, z - 1.0, x - 0.6, z - 1.0], [x + 0.95, z + 1.0, x - 0.6, z + 1.0]]) { TB([ax, 0.9, az], [bx, 0.9, bz], 0.022, 6, '#151515'); for (const [px, pz] of [[ax, az], [bx, bz]]) TB([px, 0, pz], [px, 0.9, pz], 0.022, 6, '#151515'); }
      ik.solidBox(x - 0.75, z - 1.05, x + 1.0, z + 1.05, 0, 1);
      ik.box('matte', x - 0.7, yb - 0.1, z - 0.8, x + 0.7, yb, z + 0.8, { color: '#262422' });
      const G = (g, px, py, pz, rx = 0, rz = 0) => { g.rotateX(rx); g.rotateZ(rz); ik.geo(M, g, px, py, pz, { color: W }); };
      // the chair, its back to the wall, Gallaudet seated facing the hall; Alice at his left knee, his left arm round
      // her, his right hand making the letter A (stylised from the Commons photo)
      const LA = (pts, px, py, pz, o = {}) => ik.geo(M, new THREE.LatheGeometry(pts.map(([r, h]) => new THREE.Vector2(r, h)), 12), px, py, pz, { color: W, ...o });
      const SP = (r, px, py, pz, sc) => ik.geo(M, new THREE.SphereGeometry(r, 12, 9), px, py, pz, { color: W, scale: sc });
      ik.box(M, x - 0.52, yb, z - 0.02, x - 0.06, yb + 0.42, z + 0.52, { color: W });
      ik.box(M, x - 0.54, yb + 0.42, z - 0.0, x - 0.45, yb + 1.08, z + 0.5, { color: W });
      for (const dz of [0.0, 0.5]) ik.box(M, x - 0.12, yb + 0.42, z + dz - 0.03, x - 0.06, yb + 0.6, z + dz + 0.03, { color: W });
      LA([[0.01, 0], [0.24, 0], [0.26, 0.06], [0.2, 0.16], [0.16, 0.2], [0.01, 0.21]], x - 0.3, yb + 0.4, z + 0.25, { scale: [1.05, 1, 1.25] });   // coat skirts on the seat
      ik.box(M, x - 0.1, yb + 0.12, z + 0.06, x + 0.0, yb + 0.44, z + 0.44, { color: W });                                                    // coat tails over the front
      LA([[0.01, 0], [0.15, 0], [0.14, 0.14], [0.17, 0.3], [0.19, 0.42], [0.12, 0.5], [0.01, 0.51]], x - 0.29, yb + 0.56, z + 0.25, { rz: -0.16, scale: [0.9, 1, 1.3] });   // torso
      ik.geo(M, new THREE.CylinderGeometry(0.055, 0.065, 0.12, 10), x - 0.2, yb + 1.1, z + 0.25, { color: W });                              // stock
      SP(0.1, x - 0.19, yb + 1.25, z + 0.25, [1, 1.18, 0.92]); SP(0.104, x - 0.215, yb + 1.28, z + 0.25, [0.95, 1.05, 0.98]);                // head, hair
      for (const dz of [0.13, 0.37]) {
        TB([x - 0.24, yb + 0.5, z + dz], [x + 0.2, yb + 0.53, z + dz + (dz < 0.25 ? -0.03 : 0.03)], 0.08, 10);                            // thighs
        TB([x + 0.2, yb + 0.53, z + dz + (dz < 0.25 ? -0.03 : 0.03)], [x + 0.25, yb + 0.07, z + dz + (dz < 0.25 ? -0.03 : 0.03)], 0.062, 10);   // shins
        SP(0.075, x + 0.2, yb + 0.53, z + dz + (dz < 0.25 ? -0.03 : 0.03));
        ik.box(M, x + 0.2, yb, z + dz - 0.055, x + 0.42, yb + 0.08, z + dz + 0.055, { color: W });                                            // shoes
      }
      TB([x - 0.24, yb + 1.0, z + 0.06], [x - 0.06, yb + 0.8, z - 0.1], 0.055, 8); SP(0.055, x - 0.06, yb + 0.8, z - 0.1);                // left arm round Alice
      TB([x - 0.06, yb + 0.8, z - 0.1], [x + 0.2, yb + 0.78, z - 0.2], 0.048, 8); SP(0.05, x + 0.21, yb + 0.78, z - 0.2);
      TB([x - 0.24, yb + 1.0, z + 0.44], [x - 0.02, yb + 0.8, z + 0.46], 0.055, 8); SP(0.055, x - 0.02, yb + 0.8, z + 0.46);              // right arm, the hand raised
      TB([x - 0.02, yb + 0.8, z + 0.46], [x + 0.1, yb + 1.0, z + 0.3], 0.048, 8); SP(0.055, x + 0.11, yb + 1.04, z + 0.28, [0.8, 1.2, 0.8]);
      // Alice
      LA([[0.01, 0], [0.19, 0], [0.18, 0.12], [0.12, 0.42], [0.085, 0.56], [0.01, 0.57]], x + 0.24, yb, z - 0.1);                              // dress
      ik.geo(M, new THREE.CylinderGeometry(0.065, 0.08, 0.22, 10), x + 0.22, yb + 0.66, z - 0.09, { color: W, rz: 0.12 });                   // bodice
      SP(0.08, x + 0.19, yb + 0.86, z - 0.07, [1, 1.12, 0.95]); SP(0.084, x + 0.225, yb + 0.84, z - 0.08, [0.95, 1.3, 1.0]);                 // head, long hair
      TB([x + 0.2, yb + 0.74, z + 0.0], [x + 0.12, yb + 0.56, z + 0.11], 0.03, 6);                                                         // her hand on his knee
      TB([x + 0.24, yb + 0.74, z - 0.18], [x + 0.27, yb + 0.5, z - 0.2], 0.03, 6);
      ik.spot('library-gallaudet', -137.3, 251.3, 'Gallaudet statue', (game) => game.hud.toast('Gallaudet statue', "Daniel Chester French's plaster model of Thomas Hopkins Gallaudet teaching Alice Cogswell, just inside the Gregory Drive doors.", 5200), { r: 1.8 });
    }
    slab('terrazzo2', -136.8, 332.35, -133.4, 336.2, 0, '#c8beaa'); ceil(-136.8, 332.35, -133.4, 336.2, 3.8, C.ceil, 'paint');
    wallZ(-136.95, 332.35, 336.35, 0, 5.4); wallZ(-133.25, 332.35, 336.35, 0, 5.4);
    wallX(332.35, -136.75, -132.95, 0, 5.4, [{ c: -135.1, w: 2.0, h: 2.8 }]); casing('x', 332.35, -135.1, 2.0, 0, 2.8);
    wallX(336.45, -137.3, -132.9, 0, 5.4, [{ c: -135.1, w: 1.8, h: 2.7 }], { t: 0.5, m: 'marble', c: C.stone });
    face(DAY, [[-136.1, 0, 336.78], [-134.1, 0, 336.78], [-134.1, 3.0, 336.78], [-136.1, 3.0, 336.78]], [0, 0, -1]); ik.solidBox(-136.3, 336.8, -133.9, 337.2, 0, 4);
    slab('terrazzo2', -136.0, 336.2, -134.2, 336.75, 0, '#c8beaa', { g: 0.05 });
    for (const s of [-1, 1]) openLeaf(-135.1 + s * 0.86, 336.18, 0, -1, 0, 0.84, 2.6, { glass: true });
    ik.box('matte', -136.2, 0, 333.0, -134.0, 0.012, 335.6, { color: '#3a2e26' }); exitSign(-135.1, 3.1, 336.15, PI);
    for (const s of [-1, 1]) openLeaf(-135.1 + s * 0.97, 332.2, 0, -1, 0, 0.95, 2.75, { glass: true });
  }
  // ------------------------------------------------------------------ C0140 and room 146, out to STAIR2
  {
    slab('terrazzo', -155.3, 254.6, -139.25, 258.95, 0, '#c4bcab'); ceil(-155.3, 254.6, -139.25, 258.95, 3.4, '#ecebe6');
    wallX(254.45, -155.3, -139.25, 0, 5.4); wallX(259.05, -155.3, -136.75, 0, 5.4);
    door(-151.0, 259.05, 'N', { sign: A.men }); door(-147.6, 259.05, 'N', { num: '126' }); door(-143.6, 259.05, 'N', { steel: true, w: 1.1 }); door(-139.9, 259.05, 'N', { num: '122' });
    door(-142.0, 254.45, 'S', { w: 1.0 });
    for (const x of [-152, -147, -142]) panelLight(x, 3.4, 256.8, 0.6, 1.2, 2.4);
    slab('carpet', -176.5, 251.35, -155.3, 271.6, 0, C.carpet); ceil(-176.5, 251.35, -155.3, 271.6, 3.8, '#ecebe6');
    wallZ(-176.75, 251.35, 271.75, 0, 5.4, [256.6, 260.6, 264.6, 268.6].map(c => ({ c, w: 1.3, s: 0.9, h: 3.1 })), { t: 0.5 });
    wallX(251.35, -171.35, -155.3, 0, 5.4);
    door(-169.4, 251.35, 'S', { num: '146K' }); door(-166.2, 251.35, 'S', { num: '146J' }); door(-163.0, 251.35, 'S', { num: '146I' }); door(-159.6, 251.35, 'S', { num: '146H' });
    wallZ(-155.15, 251.35, 254.6, 0, 5.4); wallZ(-155.15, 258.95, 271.75, 0, 5.4, [{ c: 264.5, w: 1.3, s: 0.9, h: 3.0 }, { c: 268.8, w: 1.3, s: 0.9, h: 3.0 }]);
    wallX(271.75, -176.5, -155.15, 0, 5.4);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) {
      const x = -172.5 + i * 4.4, z = 253.6 + j * 2.6;
      ik.table(x, z, 2.4, 1.0, { top: 'wood', topColor: C.oakL, leg: 'metal', legColor: '#2b2d30' });
      for (const d of [-0.7, 0.7]) { ik.chair(x + d, z - 0.7, 0, { color: '#3b4250' }); ik.chair(x + d, z + 0.7, PI, { color: '#3b4250' }); }
    }
    for (let r = 0; r < 4; r++) for (let i = 0; i < 6; i++) {
      const x = -173.6 + i * 3.0, z = 260.6 + r * 2.7;
      ik.table(x, z, 1.4, 0.75, { top: 'wood', topColor: '#cdbb9c', leg: 'metal', legColor: '#2b2d30' });
      ik.box('plastic', x - 0.3, 0.74, z + 0.15, x + 0.3, 1.1, z + 0.18, { color: '#141518' }); face('glow', [[x - 0.27, 0.77, z + 0.145], [x + 0.27, 0.77, z + 0.145], [x + 0.27, 1.07, z + 0.145], [x - 0.27, 1.07, z + 0.145]], [0, 0, -1], hc('#9fc4e8', 1.1));
      ik.officeChair(x, z - 0.55, 0, {});
    }
    for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) panelLight(-172.5 + i * 5.0, 3.8, 254.5 + j * 6.0, 0.6, 1.2, 2.5);
  }

  // ================================================================== SECOND FLOOR (02, y 5.4)
  // ------------------------------------------------------------------ 200B, the landing hall between the stairs
  {
    const y = Y2;
    slab('marble', -112.5, 287.0, -105.55, 294.8, y, '#e4ddd0'); slab('marble', -115.85, 287.0, -112.5, 294.8, y, '#e4ddd0', { g: 0.05 });
    ceil(-115.85, 287.0, -105.55, 294.8, 10.0, '#efe6d0', 'paint');
    ik.box('paint', -115.85, 9.6, 287.0, -105.55, 10.0, 287.35, { color: C.blue }); ik.box('paint', -115.85, 9.6, 294.45, -105.55, 10.0, 294.8, { color: C.blue });
    ik.box('paint', -114.5, 9.85, 288.3, -106.9, 9.99, 293.5, { color: '#e3d6b4' });
    chand(-110.7, 10.0, 290.9, 8.0, { r: 0.6 });
    wallX(287.0, -108.55, -105.4, y, Y3, [], { m: 'wood', c: C.oak }); wallX(294.8, -108.55, -105.4, y, Y3, [], { m: 'wood', c: C.oak });
    for (const z of [289.4, 292.4]) { ik.cyl('marble', -115.85, y, z, 0.28, 0.28, 4.6, { color: C.marbleW, seg: 16 }); ik.solidCircle(-115.85, z, 0.3, y, Y3); }
    ik.box('wood', -116.1, Y3 - 0.6, 287.0, -115.6, Y3, 294.8, { color: C.oakD });
  }
  // ------------------------------------------------------------------ the Main Reading Room, Room 200
  const EW = [250.25, 257.15, 263.85, 270.65, 277.35, 283.65, 290.75, 297.85, 304.45, 311.35, 318.15, 324.85, 331.6];
  const WW = [263.85, 270.65, 277.6, 304.35, 311.35, 318.05];
  {
    const y = Y2, yC = 13.4;
    slab({ preset: 'concrete', rough: 0.78 }, -105.4, 245.9, -91.45, 336.0, y, '#6b5b39');   // polished olive-brown (photo w30)
    ceil(-105.4, 245.9, -91.45, 336.0, yC, '#efe6d2', 'paint');
    const WIN = (c) => ({ c, w: 2.3, s: 2.6, h: 5.6 });
    wallZ(-91.1, 245.45, 336.45, y, yC + 0.2, EW.map(WIN), { t: 0.7, c: C.sage, win: false });
    wallZ(-105.55, 245.45, 336.45, y, yC + 0.2, [...WW.map(WIN), { c: 290.9, w: 3.0, h: 3.8 }], { c: C.sage, win: false });
    wallX(245.6, -105.7, -90.75, y, yC + 0.2, [-101.25, -95.35].map(WIN), { t: 0.6, c: C.sage, win: false });
    wallX(336.3, -105.7, -90.75, y, yC + 0.2, [-101.25, -95.35].map(WIN), { t: 0.6, c: C.sage, win: false });
    casing('z', -105.55, 290.9, 3.0, y, 3.8, 0.3);
    for (const s of [-1, 1]) openLeaf(-105.3, 290.9 + s * 1.48, 1, 0, y, 1.45, 3.7, { glass: true });
    // the arched windows: glazing, a fanlight, glazing bars, the printer's mark and four watermark squares
    let mk2 = 0;
    const archWin = (ax, c, s, u, w, y0, y1) => {
      const r = w / 2, nrm = ax === 'z' ? [s, 0, 0] : [0, 0, s];
      const P = (uu, yy, d) => { const [x, z] = at(ax, c, s, uu, -d); return [x, yy, z]; };
      face(WIN, [P(u - r, y0, 0.08), P(u + r, y0, 0.08), P(u + r, y1, 0.08), P(u - r, y1, 0.08)], nrm);
      for (let i = 0; i < 10; i++) {
        const a0 = PI * i / 10, a1 = PI * (i + 1) / 10;
        face(WIN, [P(u, y1, -0.01), P(u + Math.cos(a0) * r, y1 + Math.sin(a0) * r, -0.01), P(u + Math.cos(a1) * r, y1 + Math.sin(a1) * r, -0.01)], nrm);
        face('plaster', [P(u + Math.cos(a0) * r, y1 + Math.sin(a0) * r, -0.02), P(u + Math.cos(a1) * r, y1 + Math.sin(a1) * r, -0.02), P(u + Math.cos(a1) * (r + 0.2), y1 + Math.sin(a1) * (r + 0.2), -0.02), P(u + Math.cos(a0) * (r + 0.2), y1 + Math.sin(a0) * (r + 0.2), -0.02)], nrm, C.creamL);
      }
      for (const f of [-1 / 3, 1 / 3]) { const uu = u + f * r * 1.0, top = y1 + Math.sqrt(r * r - (f * r) ** 2) - 0.02; const [x, z] = at(ax, c, s, uu, 0.03); ik.box('paint', x - 0.022, y0, z - 0.022, x + 0.022, top, z + 0.022, { color: '#e9e3d4' }); }
      for (let k = 1; k < 5; k++) { const yy = y0 + (y1 - y0) * k / 5; const [x0, z0] = at(ax, c, s, u - r, 0.03), [x1, z1] = at(ax, c, s, u + r, 0.05); ik.box('paint', Math.min(x0, x1), yy - 0.02, Math.min(z0, z1), Math.max(x0, x1), yy + 0.02, Math.max(z0, z1), { color: '#e9e3d4' }); }
      { const [x0, z0] = at(ax, c, s, u - r - 0.12, 0), [x1, z1] = at(ax, c, s, u + r + 0.12, 0.16); ik.box('plaster', Math.min(x0, x1), y0 - 0.12, Math.min(z0, z1), Math.max(x0, x1), y0, Math.max(z0, z1), { color: C.creamL }); }
      const ry = ryOf(ax, s), ym = (y0 + y1) / 2 + 0.15;
      { const [x, z] = at(ax, c, s, u, -0.06); panel(GLOW, A.marks[mk2++ % 6], x, ym, z, 0.82, 0.82, ry, glowK(1.15)); }
      for (const du of [-0.72, 0.72]) for (const yy of [y0 + 0.4, y1 - 0.35]) { const [x, z] = at(ax, c, s, u + du, -0.06); panel(GLOW, A.water, x, yy, z, 0.22, 0.22, ry, glowK(1.1)); }
    };
    const glowK = (k) => hc('#ffffff', k);
    for (const z of EW) archWin('z', -91.45, -1, z, 2.3, y + 2.6, y + 5.6);
    for (const z of WW) archWin('z', -105.4, 1, z, 2.3, y + 2.6, y + 5.6);
    for (const x of [-101.25, -95.35]) { archWin('x', 245.9, 1, x, 2.3, y + 2.6, y + 5.6); archWin('x', 336.0, -1, x, 2.3, y + 2.6, y + 5.6); }
    // pilasters between the windows, frieze, cornice; the beamed ceiling
    const mids = []; for (let i = 0; i + 1 < EW.length; i++) mids.push((EW[i] + EW[i + 1]) / 2);
    for (const z of mids) ik.box('plaster', -91.6, y + 2.45, z - 0.38, -91.45, 12.6, z + 0.38, { color: '#c2caae' });
    for (const z of [258.0, 274.25, 309.0, 321.1, 332.5, 253.5, 267.25, 280.6, 300.9, 314.7]) ik.box('plaster', -105.4, y + 2.45, z - 0.38, -105.25, 12.6, z + 0.38, { color: '#c2caae' });
    for (const [x0, z0, x1, z1] of [[-105.4, 245.9, -91.45, 246.3], [-105.4, 335.6, -91.45, 336.0], [-91.85, 245.9, -91.45, 336.0], [-105.4, 245.9, -105.0, 336.0]]) { ik.box('plaster', x0, 12.95, z0, x1, yC, z1, { color: '#ece4d0' }); }
    for (const [x0, z0, x1, z1] of [[-105.4, 245.9, -91.45, 246.06], [-105.4, 335.84, -91.45, 336.0], [-91.61, 245.9, -91.45, 336.0], [-105.4, 245.9, -105.24, 336.0]]) ik.box('paint', x0, 12.55, z0, x1, 12.95, z1, { color: C.sageD });
    for (let k = 1; k < 27; k++) { const z = 245.9 + k * (90.1 / 27); ik.box('plaster', -105.0, yC - 0.5, z - 0.18, -91.85, yC, z + 0.18, { color: '#e9e0cb' }); ik.box('paint', -105.0, yC - 0.52, z - 0.19, -91.85, yC - 0.48, z + 0.19, { color: '#c9b27a' }); }
    for (const x of [-100.5, -96.35]) ik.box('plaster', x - 0.16, yC - 0.38, 246.3, x + 0.16, yC, 335.6, { color: '#e9e0cb' });
    for (const x of [-102.35, -94.35]) for (const z of EW) drum(x, yC, z, 9.4);
    // low oak bookcases all round
    cases('z', -91.45, -1, 246.4, 335.5, y, 2.35);
    for (const [a, b] of [[246.4, 257.6], [259.4, 289.0], [292.8, 323.6], [325.4, 335.5]]) cases('z', -105.4, 1, a, b, y, 2.35);
    cases('x', 245.9, 1, -104.95, -91.9, y, 2.35); cases('x', 336.0, -1, -104.95, -91.9, y, 2.35);
    door(-105.4, 258.5, 'E', { y, off: 0.02, num: '220' }); door(-105.4, 324.5, 'E', { y, off: 0.02, num: '225' });
    // long oak tables across the room each side of the centre aisle, six chairs each
    const rows = []; for (let z = 250.0; z <= 286.1; z += 3.0) rows.push(z); for (let z = 296.0; z <= 332.1; z += 3.0) rows.push(z);
    for (const z of rows) for (const x of [-102.35, -94.35]) {
      ik.table(x, z, 3.6, 1.1, { y, top: 'oak', topColor: C.oakL2, leg: 'oak', legColor: C.goak });
      for (const d of [-1.2, 0, 1.2]) { ik.chair(x + d, z - 0.78, 0, { y, mat: 'oak', color: C.oakL2, leg: 'oak', legColor: C.goak }); ik.chair(x + d, z + 0.78, PI, { y, mat: 'oak', color: C.oakL2, leg: 'oak', legColor: C.goak }); seats.push([x + d, z - 0.78, 0], [x + d, z + 0.78, PI]); }
    }
    ik.spot('library-reading-room', -98.4, 300.5, 'Main Reading Room', (game) => game.hud.toast('Room 200, the Main Reading Room', "Three hundred feet of fumed oak under a beamed ceiling. Every window carries a stained-glass copy of an old printer's mark by J. Scott Williams. The quiet dash starts at the brass sign at the north end.", 6400), { y, r: 2.6 });
  }
  // ------------------------------------------------------------------ Room 204, the Circulation and Card Catalog Room (the old delivery room), and the stacks entrance
  {
    const y = Y2;
    slab('terrazzo', -140.6, 279.6, -115.85, 302.4, y, '#c9bb98');
    ceil(-140.6, 279.6, -136.75, 302.4, Y3, '#ece4d0', 'paint');
    ceil(-136.75, 279.6, -115.85, 285.35, Y3, '#ece4d0', 'paint'); ceil(-136.75, 297.15, -115.85, 302.4, Y3, '#ece4d0', 'paint');
    ceil(-136.75, 285.35, -115.85, 297.15, 14.2, '#efe6d2', 'paint');
    const AWN = [-130.35, -126.05, -122.0, -117.85].map(c => ({ c, w: 1.15, s: 1.1, h: 4.1 }));
    wallX(279.45, -136.75, -115.85, y, Y3, AWN, { t: 0.4 }); wallX(302.55, -136.75, -115.85, y, Y3, AWN, { t: 0.4 });
    const CLW = [-134.6, -130.35, -126.05, -122.0, -117.85].map(c => ({ c, w: 1.1, s: 0.6, h: 3.5 }));
    wallX(285.35, -136.75, -115.85, Y3, 14.4, CLW); wallX(297.15, -136.75, -115.85, Y3, 14.4, CLW);
    wallZ(-136.75, 285.35, 297.15, Y3, 14.4); wallZ(-115.85, 285.35, 297.15, Y3, 14.4, [], { m: 'wood', c: C.oak });
    for (const z of [285.35, 297.15]) { ik.box('plaster', -136.75, Y3 - 0.65, z - 0.3, -115.85, Y3, z + 0.3, { color: '#e6dcc4' }); ik.box('paint', -136.75, Y3 - 0.7, z - 0.32, -115.85, Y3 - 0.62, z + 0.32, { color: '#c9b27a' }); }
    for (let k = 1; k < 6; k++) { const x = -136.75 + k * 20.9 / 6; ik.box('plaster', x - 0.15, 13.85, 285.35, x + 0.15, 14.2, 297.15, { color: '#e6dcc4' }); }
    dado('x', 279.65, 1, -136.75, -115.85, y); dado('x', 302.35, -1, -136.75, -115.85, y);
    for (const x of [-131.0, -125.5, -120.0]) { ik.tube(IRON, [x, 14.2, 291.25], [x, 10.6, 291.25], 0.012, 4); ik.geo(BRASS, new THREE.CylinderGeometry(0.42, 0.3, 0.5, 12, 1, true), x, 10.35, 291.25); ik.geo('glow', new THREE.SphereGeometry(0.3, 14, 10), x, 10.1, 291.25, { color: hc('#ffe8c4', 2.2) }); }
    for (const x of [-131.0, -124.0, -119.0]) for (const z of [282.5, 299.8]) panelLight(x, Y3, z, 0.9, 0.9, 2.2);
    // the circulation desk along the west side, the librarian's side toward the stacks
    ik.box('wood', -133.85, y, 285.6, -133.2, y + 1.0, 296.2, { color: C.oak }); ik.box('marble', -133.95, y + 1.0, 285.5, -133.1, y + 1.06, 296.3, { color: '#e2d8c4' });
    for (let z = 286.2; z < 296; z += 1.1) ik.box('wood', -133.2, y + 0.15, z - 0.4, -133.16, y + 0.9, z + 0.4, { color: C.oakD });
    for (const z of [285.6, 296.2]) ik.box('wood', -135.6, y, z - 0.3, -133.2, y + 1.0, z + 0.3, { color: C.oak });
    ik.solidBox(-133.95, 285.3, -133.1, 296.5, y, y + 1.06); ik.solidBox(-135.6, 285.3, -133.2, 285.9, y, y + 1.0); ik.solidBox(-135.6, 295.9, -133.2, 296.5, y, y + 1.0);
    for (const z of [288.4, 293.0]) { ik.box('plastic', -133.75, y + 1.06, z - 0.25, -133.3, y + 1.4, z + 0.25, { color: '#1b1c1f' }); face('glow', [[-133.76, y + 1.1, z + 0.22], [-133.76, y + 1.1, z - 0.22], [-133.76, y + 1.37, z - 0.22], [-133.76, y + 1.37, z + 0.22]], [-1, 0, 0], hc('#cfe0f2', 1.1)); }
    // card catalog cabinets: drawer fronts both sides, a reference ledge on top
    const cab = (x0, x1, z) => {
      ik.box('wood', x0, y, z - 0.3, x1, y + 0.18, z + 0.3, { color: C.oakD });
      ik.box('wood', x0, y + 0.18, z - 0.27, x1, y + 1.32, z + 0.27, { color: C.oak, skip: 'ns' });
      for (const s of [-1, 1]) { const L = x1 - x0, n = Math.max(1, Math.round(L / 0.62)); for (let i = 0; i < n; i++) { const a = x0 + L * i / n, b = x0 + L * (i + 1) / n; panel(SIGN, A.catalog, (a + b) / 2, y + 0.75, z + s * 0.272, b - a - 0.02, 1.12, s > 0 ? 0 : PI); } }
      ik.box('wood', x0 - 0.04, y + 1.32, z - 0.34, x1 + 0.04, y + 1.38, z + 0.34, { color: C.oakT });
      ik.solidBox(x0, z - 0.34, x1, z + 0.34, y, y + 1.38);
    };
    for (const z of [282.4, 299.8]) for (const x0 of [-131.2, -127.6, -124.0, -120.4]) cab(x0, x0 + 2.8, z);
    for (const z of [287.2, 294.6]) for (const x0 of [-130.4, -126.2, -122.0]) cab(x0, x0 + 3.2, z);
    ik.spot('library-card-catalog', -124.6, 290.9, 'Pull a catalog drawer', (game) => FUN.cards(game), { y, r: 2.6 });
    ik.spot('library-circulation', -132.4, 290.9, 'Circulation desk', (game) => game.hud.toast('Circulation desk', 'Check out, return, pick up holds. The stacks start right behind it.', 3800), { y, r: 1.6 });
    // the stacks entrance: a glass screen across the west wall with an open gate in the middle; the Main Stacks beyond
    wallZ(-140.75, 254.15, 327.65, y, Y3, [{ c: 256.75, w: 4.3, h: 4.0 }, { c: 291.4, w: 8.0, h: 4.6 }, { c: 325.7, w: 3.4, h: 3.8 }]);
    for (const [za, zb] of [[287.45, 290.45], [292.35, 295.35]]) ik.box('glass', -140.78, y, za, -140.72, y + 2.45, zb);
    for (const z of [287.4, 288.95, 290.45, 292.35, 293.85, 295.4]) ik.box('metal', -140.82, y, z - 0.03, -140.68, y + 2.45, z + 0.03, { color: '#3a3632' });
    ik.box('metal', -140.84, y + 2.45, 287.4, -140.66, y + 2.53, 295.4, { color: '#3a3632' });
    ik.box('paint', -140.86, y + 2.53, 287.4, -140.64, y + 4.6, 295.4, { color: '#2e2922' });
    panel(SIGN, A.stacksSign, -140.63, y + 3.5, 291.4, 4.6, 0.86, PI / 2);
    ik.solidBox(-141.0, 287.3, -140.5, 290.45, y, Y3); ik.solidBox(-141.0, 292.35, -140.5, 295.5, y, Y3);
    slab('terrazzo', -141.1, 290.45, -140.5, 292.35, y, '#c9bb98', { g: 0.02 });
    {
      // Deck 5 of the Main Stacks: low ceiling, steel ranges either side of a centre aisle, a flag on every range end
      const SX0 = -166.6, SX1 = -140.9, SZ0 = 281.0, SZ1 = 301.8, H = 2.5, GR = '#cbc6ba';
      slab('concrete', SX0, SZ0, SX1, SZ1, y, '#a9a498');
      ceil(SX0, SZ0, SX1, SZ1, y + H, '#dcd8cc', 'paint');
      wallX(SZ0 - 0.15, SX0 - 0.3, SX1, y, y + H, [], { c: GR }); wallX(SZ1 + 0.15, SX0 - 0.3, SX1, y, y + H, [], { c: GR }); wallZ(SX0 - 0.15, SZ0 - 0.3, SZ1 + 0.3, y, y + H, [], { c: GR });
      for (const [za, zb] of [[SZ0, 287.4], [295.4, SZ1]]) ik.box('paint', SX1 - 0.02, y, za, SX1, y + H, zb, { color: GR });
      ik.box('paint', SX1 - 0.04, y + 2.45, 287.4, SX1, y + H, 295.4, { color: '#3a3632' });
      const rangeZ = (x, z0, z1, k0) => {
        ik.box('steel', x - 0.25, y, z0, x + 0.25, y + 2.2, z1, { color: '#c8c4ba', skip: 'b' });
        const n = 6, sh = 2.05 / n, nb = Math.round((z1 - z0) / 1.05), bw = (z1 - z0) / nb;
        for (let b = 0; b < nb; b++) for (let k = 0; k < n; k++) for (const s of [-1, 1]) spineRow('z', x + s * 0.26, s, z0 + b * bw + 0.03, z0 + (b + 1) * bw - 0.03, y + 0.1 + k * sh, y + 0.1 + k * sh + sh * 0.86, k0 + b * 7 + k * 5 + (s > 0 ? 1 : 2));
        ik.solidBox(x - 0.27, z0, x + 0.27, z1, y, y + 2.2);
      };
      for (let i = 0; i < STK.N; i++) for (const sd of [0, 1]) {
        const [z0, z1] = STK.Z[sd], x = STK.XR(i), k = sd * 11 + i, zf = sd ? z0 - 0.3 : z1 + 0.3;
        rangeZ(x, z0, z1, k * 13);
        ik.box('metal', x - 0.01, y + 1.79, zf - 0.29, x + 0.01, y + 2.1, zf + 0.29, { color: '#3a3632' });
        panel(SIGN, A.flags[k], x + 0.014, y + 1.945, zf, 0.56, 0.28, PI / 2); panel(SIGN, A.flags[k], x - 0.014, y + 1.945, zf, 0.56, 0.28, -PI / 2);
        ik.box('glow', x - 1.05, y + H - 0.03, z0 + 0.3, x - 0.95, y + H - 0.004, z1 - 0.3, { color: hc('#f4f6ee', 1.9), skip: 't' });
      }
      ik.box('glow', -165.0, y + H - 0.03, 291.3, -142.2, y + H - 0.004, 291.5, { color: hc('#f4f6ee', 1.9), skip: 't' });
      ik.box('glow', -142.5, y + H - 0.03, 282.0, -142.3, y + H - 0.004, 300.8, { color: hc('#f4f6ee', 1.9), skip: 't' });
      panel(SIGN, A.half[0], -142.88, y + 2.2, 289.2, 1.5, 0.56, PI / 2); panel(SIGN, A.half[1], -142.88, y + 2.2, 293.6, 1.5, 0.56, PI / 2);
      ik.box('metal', -142.94, y + 1.9, 288.4, -142.9, y + H, 290.0, { color: '#3a3632' }); ik.box('metal', -142.94, y + 1.9, 292.8, -142.9, y + H, 294.4, { color: '#3a3632' });
      // a book truck by the gate, a step stool, the carrel in the far corner
      ik.box('metal', -142.5, y + 0.12, 285.3, -142.0, y + 0.16, 286.3, { color: '#6d6a62' }); ik.box('metal', -142.5, y + 0.58, 285.3, -142.0, y + 0.62, 286.3, { color: '#6d6a62' }); ik.box('metal', -142.5, y + 1.0, 285.3, -142.0, y + 1.04, 286.3, { color: '#6d6a62' });
      for (const z of [285.3, 286.27]) ik.box('metal', -142.5, y, z, -142.0, y + 1.06, z + 0.03, { color: '#6d6a62' });
      spineRow('z', -142.52, -1, 285.35, 286.25, y + 0.62, y + 0.9, 3); spineRow('z', -141.98, 1, 285.35, 286.25, y + 0.62, y + 0.9, 9); spineRow('z', -142.52, -1, 285.35, 286.0, y + 0.16, y + 0.42, 5); spineRow('z', -141.98, 1, 285.35, 286.0, y + 0.16, y + 0.42, 6);
      ik.solidBox(-142.55, 285.25, -141.95, 286.35, y, y + 1.06);
      ik.cyl('plastic', -165.6, y, 290.3, 0.2, 0.26, 0.36, { color: '#8a2f24', seg: 12 });
      ik.box('wood', -166.45, y + 0.72, 299.6, -165.6, y + 0.76, 301.5, { color: C.oak }); ik.box('wood', -166.45, y, 299.6, -166.4, y + 1.35, 301.5, { color: C.oak }); for (const z of [299.6, 301.46]) ik.box('wood', -166.45, y, z, -165.6, y + 1.35, z + 0.04, { color: C.oak });
      ik.solidBox(-166.5, 299.55, -165.6, 301.55, y, y + 1.35);
      ik.chair(-165.15, 300.55, -PI / 2, { y, mat: 'oak', color: C.oakL2, leg: 'oak', legColor: C.goak });
      ik.cyl(BRASS, -166.2, y + 0.76, 300.0, 0.07, 0.09, 0.03, { seg: 10 }); ik.tube(BRASS, [-166.2, y + 0.78, 300.0], [-166.2, y + 1.08, 300.0], 0.012, 5); ik.geo('glow', new THREE.SphereGeometry(0.08, 10, 6), -166.15, y + 1.1, 300.0, { color: hc('#bfe6b0', 2.2) });
      for (let k = 0; k < 5; k++) ik.box('paint', -166.25 + (k % 2) * 0.03, y + 0.76 + k * 0.045, 300.75, -165.95 + (k % 2) * 0.03, y + 0.8 + k * 0.045, 301.2, { color: ['#6c1d1d', '#1d3858', '#2c4a2b', '#7a5a2a', '#4d1c2a'][k] });
      for (const z of [300.3, 300.45, 300.62]) ik.cyl('plastic', -165.85, y + 0.76, z, 0.035, 0.03, 0.09, { color: '#efe9da', seg: 8 });
      ik.spot('library-carrel', -165.2, 300.55, 'Look at the carrel', (game) => FUN.carrel(game), { y, r: 1.4 });
    }
    ik.spot('library-stacks', -139.8, 291.4, 'Take a call slip', (game) => FUN.stacks(game), { y, r: 1.7 });
  }
  // ------------------------------------------------------------------ the second-floor corridors (C0205 north, C0204 south) and STAIR5
  {
    const y = Y2, yc = 9.4;
    slab('terrazzo', -140.6, 254.3, -136.9, 279.6, y, '#c4bcab'); ceil(-140.6, 254.3, -136.9, 279.6, yc, '#ecebe6');
    slab('terrazzo', -155.3, 254.6, -140.6, 258.95, y, '#c4bcab'); ceil(-155.3, 254.6, -140.6, 258.95, yc, '#ecebe6');
    slab('terrazzo', -140.6, 302.4, -136.9, 327.5, y, '#c4bcab'); ceil(-140.6, 302.4, -136.9, 327.5, yc, '#ecebe6');
    slab('terrazzo', -150.6, 323.95, -140.6, 327.5, y, '#c4bcab'); ceil(-150.6, 323.95, -140.6, 327.5, yc, '#ecebe6');
    wallX(254.15, -155.45, -136.75, y, Y3);
    wallX(259.05, -155.45, -140.75, y, Y3);
    wallZ(-155.45, 254.15, 259.05, y, Y3);
    wallZ(-136.9, 254.15, 279.45, y, Y3); wallZ(-136.9, 302.55, 327.5, y, Y3);
    wallX(323.85, -150.75, -140.75, y, Y3); wallX(327.65, -150.75, -140.45, y, Y3); wallZ(-150.75, 323.85, 327.65, y, Y3);
    door(-155.45, 256.8, 'E', { y, double: true, w: 1.8, h: 2.6, num: '246' });
    ik.spot('library-hpnl', -154.2, 256.8, 'Room 246', (game) => game.hud.toast('Main Library 246', 'The History, Philosophy, and Newspaper Library.', 3600), { y, r: 1.6 });
    door(-151.0, 259.05, 'N', { y, sign: A.men }); door(-147.5, 259.05, 'N', { y, sign: A.women }); door(-143.6, 259.05, 'N', { y, steel: true, w: 1.1 });
    door(-151.8, 254.15, 'S', { y, num: '244' }); door(-147.0, 254.15, 'S', { y, num: '230' }); door(-142.6, 254.15, 'S', { y, num: '222' });
    door(-136.9, 256.8, 'W', { y, double: true, w: 1.6, num: '220' }); door(-136.9, 268.0, 'W', { y, num: '202' });
    door(-136.9, 304.6, 'W', { y, num: '203' }); door(-136.9, 309.4, 'W', { y, num: '209' }); door(-136.9, 312.8, 'W', { y, num: '213' }); door(-136.9, 316.6, 'W', { y, num: '225B' }); door(-136.9, 322.6, 'W', { y, double: true, w: 1.6, num: '225' });
    door(-149.0, 323.85, 'S', { y, sign: A.men }); door(-146.0, 323.85, 'S', { y, sign: A.women });
    for (let z = 257; z < 279; z += 5) panelLight(-138.75, yc, z, 0.6, 1.2, 2.4);
    for (let z = 305; z < 327; z += 5) panelLight(-138.75, yc, z, 0.6, 1.2, 2.4);
    for (const x of [-152, -147, -144]) panelLight(x, yc, 256.8, 0.6, 1.2, 2.4);
    // STAIR5: two flights round a centre wall, the second floor to the third
    slab('terrazzo', -140.3, 327.5, -136.9, 329.0, y, '#c4bcab', { g: 0.05 });
    ceil(-140.3, 327.5, -136.9, 329.0, 9.85, '#ecebe6');
    ik.stairs(-140.3, 329.0, -138.7, 333.35, y, 7.7, '+z', { mat: 'terrazzo', color: '#b5ad9c', rail: false });
    ik.box('terrazzo', -140.3, 7.55, 333.35, -136.9, 7.7, 335.2, { color: '#b5ad9c' }); ik.floorZone(R4(-140.3, 333.3, -136.9, 335.2), 7.7);
    ik.stairs(-138.5, 329.0, -136.9, 333.35, 7.7, Y3, '-z', { mat: 'terrazzo', color: '#b5ad9c', rail: false });
    ik.box('plaster', -138.7, y, 329.0, -138.5, 7.7, 333.35, { color: C.cream }); ik.solidBox(-138.7, 329.0, -138.5, 333.35, y, 7.7);
    ik.box('plaster', -138.5, y, 329.0, -136.9, 7.7, 333.35, { color: C.cream, skip: 't' }); ik.solidBox(-138.5, 329.0, -136.9, 333.35, y, 7.55);
    iron(-138.6, 333.35, 7.7, -138.6, 329.0, Y3); iron(-140.3, 329.0, Y3, -138.6, 329.0, Y3);
    hand(-140.2, 329.0, y, -140.2, 333.35, 7.7); hand(-137.0, 333.35, 7.7, -137.0, 329.0, Y3);
    wallZ(-140.45, 327.5, 335.4, y, 13.6); wallZ(-136.75, 327.5, 335.4, y, 13.6); wallX(335.35, -140.45, -136.75, y, 13.6, [{ c: -138.6, w: 1.0, s: 3.2, h: 5.2 }]);
    ceil(-140.3, 329.0, -136.9, 335.2, 13.4, '#ecebe6'); panelLight(-138.6, 13.4, 332.0, 0.6, 1.2, 2.4);
  }

  // ================================================================== THIRD FLOOR (03, y 10.0)
  {
    const y = Y3, yc = 13.4;
    slab('terrazzo', -140.6, 254.4, -136.9, 329.0, y, '#c4bcab'); ceil(-140.6, 254.4, -136.9, 329.0, yc, '#ecebe6');
    slab('terrazzo', -155.3, 254.4, -122.95, 258.35, y, '#c4bcab'); ceil(-155.3, 254.4, -122.95, 258.35, yc, '#ecebe6');
    wallZ(-140.75, 258.45, 327.5, y, yc + 0.2);
    wallZ(-136.85, 258.45, 327.5, y, yc + 0.2, [262.0, 266.5, 271.0, 275.5, 304.5, 309.0, 313.5, 318.0].map(c => ({ c, w: 1.2, s: 0.9, h: 2.7 })));
    wallX(254.25, -155.45, -122.85, y, yc + 0.2); wallX(258.45, -155.45, -140.75, y, yc + 0.2, [{ c: -143.7, w: 4.2, s: 0.85, h: 2.75, g: 'glass' }]); wallX(258.45, -136.85, -122.85, y, yc + 0.2);
    wallZ(-155.45, 254.25, 258.45, y, yc + 0.2); wallZ(-122.85, 254.25, 258.45, y, yc + 0.2);
    door(-140.75, 262.6, 'E', { y, num: '324' }); door(-140.75, 266.6, 'E', { y, num: '322' }); door(-140.75, 270.4, 'E', { y, num: '320' });
    door(-140.75, 312.6, 'E', { y, num: '323C' }); door(-140.75, 317.6, 'E', { y, num: '323' }); door(-140.75, 325.0, 'E', { y, num: '325' });
    door(-136.85, 325.8, 'W', { y, double: true, w: 1.7, num: '321' });
    door(-155.45, 256.35, 'E', { y, double: true, w: 1.8, h: 2.6, num: '346' });
    door(-147.6, 254.25, 'S', { y, num: '328' }); door(-139.0, 254.25, 'S', { y, w: 1.0 }); door(-131.5, 254.25, 'S', { y, num: '314' }); door(-126.8, 254.25, 'S', { y, num: '308' });
    door(-151.0, 258.45, 'N', { y, sign: A.men }); door(-147.5, 258.45, 'N', { y, sign: A.women });
    door(-134.4, 258.45, 'N', { y, num: '316' }); door(-130.8, 258.45, 'N', { y, num: '312' }); door(-127.4, 258.45, 'N', { y, num: '310' });
    door(-122.85, 256.35, 'W', { y, num: '306' });
    for (let z = 257; z < 328; z += 5) panelLight(-138.75, yc, z, 0.6, 1.2, 2.4);
    for (const x of [-152, -147, -142, -132, -127]) panelLight(x, yc, 256.35, 0.6, 1.2, 2.4);
    ik.spot('library-rbml', -154.2, 256.35, 'Room 346', (game) => game.hud.toast('Rare Book & Manuscript Library', 'Room 346. Pencils only past this door.', 3600), { y, r: 1.6 });
    ik.spot('library-ias', -137.9, 325.8, 'Room 321', (game) => game.hud.toast('International and Area Studies Library', 'Room 321, by the south stair.', 3600), { y, r: 1.6 });
  }

  // ================================================================== THINGS TO DO (the stacks hunt, the quiet dash, the card
  // drawers, the microfilm reader, the treasures window). Flags: lib-hunt (times done), lib-hunt-best (s), lib-quiet,
  // lib-quiet-best, lib-cards / lib-film / lib-rare (bit masks of what has been seen), lib-carrel.
  const addL = (me, x, yy, z, ry = 0) => { me.position.set(z - OZ, yy, OX - x); me.rotation.y = ry + PI / 2; ik.root.add(me); return me; };
  const give = (game, n, why) => { try { if (game.fun && game.fun.award) game.fun.award(n, why); } catch { /* no points yet */ } };
  const snd = (game) => (game.activities && game.activities.audio) || null;
  const fl = (k) => (I && I.flags ? I.flags[k] : 0) || 0, setF = (k, v) => { if (I) I.setFlag(k, v); };
  const bits = (m) => { let n = 0; for (; m; m >>= 1) n += m & 1; return n; };
  const fmt = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  let hud = null, hudH = '';
  const hudSet = (html) => {
    if (!hud) { hud = document.createElement('div'); hud.style.cssText = 'position:fixed;right:14px;top:32%;z-index:30;max-width:240px;padding:10px 12px;border-radius:10px;background:rgba(19,41,75,.9);color:#fff;font:600 13px/1.4 system-ui,-apple-system,"Segoe UI",sans-serif;pointer-events:none;box-shadow:0 4px 14px rgba(0,0,0,.35);border:1px solid rgba(255,255,255,.2)'; document.body.appendChild(hud); hudH = ''; }
    if (hudH !== html) { hud.innerHTML = html; hudH = html; }
  };
  const hudOff = () => { if (hud) { hud.remove(); hud = null; hudH = ''; } };
  const canvasMesh = (w, h, cw, ch, k = 1.15) => {
    const c2 = document.createElement('canvas'); c2.width = cw; c2.height = ch;
    const tx = new THREE.CanvasTexture(c2); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4;
    return { me: new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tx, color: new THREE.Color(k, k, k) })), g: c2.getContext('2d'), tx, w: cw, h: ch };
  };
  const wrap = (g, s, x, yy, maxW, lh) => { let ln = ''; for (const wd of s.split(' ')) { if (ln && g.measureText(ln + ' ' + wd).width > maxW) { g.fillText(ln, x, yy); yy += lh; ln = wd; } else ln = ln ? ln + ' ' + wd : wd; } if (ln) g.fillText(ln, x, yy); return yy + lh; };

  // ---- 1. the call-number hunt in the Main Stacks
  const BOOKS = [   // call number, title, side (0 north, 1 south), range, how far along it, shelf height
    ['004.16', "The ILLIAC Owner's Manual", 0, 0, 0.3, 1.25], ['153.12', 'Memory for People Who Forgot the Reading', 0, 2, 0.7, 0.9], ['338.47', 'The Economics of the Late-Night Burrito', 0, 5, 0.45, 1.6],
    ['378.773', 'A Short History of a Large University', 0, 7, 0.2, 1.25], ['419.7', 'Signs and Their Speakers', 0, 9, 0.6, 0.9], ['510.9', 'Proof by Intimidation: A Memoir', 1, 1, 0.5, 1.6],
    ['523.4', 'Planets Seen from the Observatory Lawn', 1, 2, 0.25, 1.25], ['599.36', 'Squirrels of the Main Quad: A Field Guide', 1, 3, 0.75, 0.9], ['621.38', 'Transistors and Other Bright Ideas', 1, 4, 0.4, 1.6],
    ['633.15', 'Corn: The Morrow Plots Story', 1, 5, 0.65, 1.25], ['786.8', 'Chimes for Beginners (and Their Neighbors)', 1, 8, 0.3, 0.9], ['796.33', 'Three Yards and a Cloud of Dust', 1, 8, 0.8, 1.6], ['977.3', 'Illinois: A Prairie History', 1, 10, 0.5, 1.25],
  ];
  const hunt = { on: false, left: new Set(), list: [], t: 0 };
  const markM = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 0.62, 0.1) });
  const marks = BOOKS.map(([cn, , sd, i, f, hh], k) => {
    const [z0, z1] = STK.Z[sd], x = STK.XR(i), z = z0 + (z1 - z0) * f;
    ik.spot('library-book-' + k, x - 0.85, z, `Pull ${cn} from the shelf`, (game) => FUN.pull(k, game), { y: Y2, r: -1 });
    const me = addL(new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.34, 0.07), markM), x - 0.33, Y2 + hh, z); me.visible = false; return me;
  });
  const slip = () => 'CALL SLIP<br>' + hunt.list.map(k => `<span style="opacity:${hunt.left.has(k) ? 1 : 0.5}">${hunt.left.has(k) ? '□' : '✓'} <b>${BOOKS[k][0]}</b> ${BOOKS[k][1]}</span>`).join('<br>') + `<br><span style="opacity:.75">${fmt(hunt.t)} · follow the range flags</span>`;
  FUN.stacks = (game) => {
    if (hunt.on) { game.hud.toast('Call slip', 'Still to pull: ' + [...hunt.left].map(k => BOOKS[k][0]).join(', ') + '. North side 000 to 499, south side 500 to 999.', 5200); return; }
    const pool = BOOKS.map((_, k) => k), list = [];
    while (list.length < 3) { const k = pool.splice(Math.floor(Math.random() * pool.length), 1)[0]; if (!list.some(j => BOOKS[j][2] === BOOKS[k][2] && BOOKS[j][3] === BOOKS[k][3])) list.push(k); }
    hunt.on = true; hunt.t = 0; hunt.list = list; hunt.left = new Set(list);
    for (const k of list) marks[k].visible = true;
    const a = snd(game); if (a) a.blip(660, 0.1);
    game.hud.toast('Call slip', 'Three books to pull from the Main Stacks. The flags on the range ends give the call numbers: 000 to 499 on the north side, 500 to 999 on the south. The clock is running.', 7000);
  };
  FUN.pull = (k, game) => {
    if (!hunt.on || !hunt.left.has(k)) return;
    hunt.left.delete(k); marks[k].visible = false;
    const a = snd(game);
    if (hunt.left.size) { if (a) a.blip(880, 0.12); game.hud.toast('Found it', `${BOOKS[k][1]} (${BOOKS[k][0]}). ${hunt.left.size} to go.`, 3600); return; }
    const t = hunt.t, best = fl('lib-hunt-best'), first = !fl('lib-hunt'), rec = !best || t < best;
    hunt.on = false; hudOff(); if (a) a.success();
    setF('lib-hunt', fl('lib-hunt') + 1); if (rec) setF('lib-hunt-best', Math.round(t * 10) / 10);
    give(game, first ? 15 : t < 60 ? 5 : 3, first ? 'Call-number hunt' : 'Three more books');
    game.hud.toast('All three books', `${BOOKS[k][1]} completes the slip in ${fmt(t)}${rec && !first ? ', a new best' : ''}. ${t < 60 ? 'The pages in the stacks could use you.' : 'The librarian stamps it without looking up.'}`, 6000);
  };
  FUN.carrel = (game) => {
    const first = !fl('lib-carrel'); if (first) { setF('lib-carrel', 1); give(game, 5, 'The far corner of the stacks'); }
    game.hud.toast('Carrel 12', 'A thesis draft dated last spring, three paper cups, a green lamp left on, and a note: "Back in five minutes."', 5200);
  };

  // ---- 2. the quiet dash down Room 200: sprint in bursts, but the room's patience runs out at 100
  const QZ0 = 248.6, QZ1 = 332.8, QPAR = 23;
  const hush = { on: false, t: 0, noise: 0, shh: 0 };
  for (const [z, ry] of [[QZ0 - 1.0, 0], [QZ1 + 1.0, PI]]) {
    ik.cyl(BRASS, -98.4, Y2, z, 0.17, 0.2, 0.03, { seg: 14 }); ik.tube(BRASS, [-98.4, Y2, z], [-98.4, Y2 + 1.15, z], 0.02, 8);
    ik.box('wood', -98.72, Y2 + 1.12, z - 0.02, -98.08, Y2 + 1.5, z + 0.02, { color: C.oakD });
    panel(SIGN, A.quiet, -98.4, Y2 + 1.31, z + (ry ? -0.022 : 0.022), 0.6, 0.3, ry);
    ik.solidCircle(-98.4, z, 0.2, Y2, Y2 + 1.5);
  }
  const ring = addL(new THREE.Mesh(new THREE.RingGeometry(0.75, 0.95, 28).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.5, 0.8, 0.25), transparent: true, opacity: 0.85 })), -98.4, Y2 + 0.02, QZ1); ring.visible = false;
  ik.spot('library-quiet-dash', -98.4, QZ0, 'Start the quiet dash', (game) => FUN.hush(game), { y: Y2, r: 1.5 });
  FUN.hush = (game) => {
    if (hush.on) return;
    hush.on = true; hush.t = 0; hush.noise = 0; ring.visible = true;
    const a = snd(game); if (a) a.blip(520, 0.1);
    game.hud.toast('The quiet dash', `Reach the south end of Room 200 in ${QPAR} seconds. Walking is silent; running fills the noise meter, and at 100 every reader looks up. Run in bursts.`, 7000);
  };
  const hushEnd = (game, how) => {
    hush.on = false; hush.shh = 14; ring.visible = false; hudOff();   // (the game has just told you: the room itself says nothing for a while)
    const a = snd(game), t = hush.t;
    if (how === 'loud') { if (a) a.thud(); game.hud.toast('Shhh!', 'Forty readers look up at once. Back to the north end to try again, on tiptoe this time.', 4600); }
    else if (how === 'left') game.hud.toast('The quiet dash', 'You slipped out of the aisle. The room goes back to its reading.', 3200);
    else if (t > QPAR) game.hud.toast('Silent, but slow', `${t.toFixed(1)} seconds. Nobody noticed you, including the clock: the mark is ${QPAR}.`, 4600);
    else {
      const best = fl('lib-quiet-best'), first = !fl('lib-quiet'), rec = !best || t < best;
      setF('lib-quiet', fl('lib-quiet') + 1); if (rec) setF('lib-quiet-best', Math.round(t * 10) / 10);
      if (a) a.success(); give(game, first ? 15 : 2, first ? 'The quiet dash' : 'Quiet again');
      game.hud.toast('Not a page turned', `Three hundred feet in ${t.toFixed(1)} seconds and nobody looked up${rec && !first ? ': a new best' : ''}.`, 5200);
    }
  };

  // ---- 3. the card catalog: a drawer slides out, a card comes up (twelve to collect)
  const CARDS = [
    'Squirrels, Campus. See also: Acorns; Quad, Main; Boldness.', 'Corn. See: Morrow Plots. See also: Libraries, underground, reasons for.', 'Chimes, Altgeld. See also: Noon; Requests, unusual.',
    'Alma Mater (statue). See also: Graduation photographs, queues for.', 'Engineering Open House. See also: Explosions, supervised.', 'Wind, Prairie. See also: Umbrellas, former.',
    'Green Street. See also: Lunch; Dinner; Second dinner.', 'Finals week. See: Coffee. See also: Reading Room, seats, scarcity of.', 'Illini Suit. No entries found. (Try: Rumors.)',
    'Steam tunnels. This card has been removed. Do not ask at the desk.', 'Dewey Decimal System. See also: Tradition; Stubbornness.', 'Overdue books. See: Your account. See also: Amnesty, hope of.',
  ];
  const drawer = new THREE.Group();
  {
    const wd = new THREE.MeshStandardMaterial({ color: '#7a5130', roughness: 0.6 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.125, 0.12, 0.5), wd); drawer.add(body);
    const cards = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.04, 0.4), new THREE.MeshStandardMaterial({ color: '#efe6cf', roughness: 0.8 })); cards.position.set(0, 0.07, -0.02); drawer.add(cards);
    const pull = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 6), new THREE.MeshStandardMaterial({ color: '#b8924a', roughness: 0.35, metalness: 0.8 })); pull.position.set(0, -0.02, 0.26); drawer.add(pull);
    const up = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.075, 0.004), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.5, 1.42, 1.2) })); up.position.set(0, 0.12, 0.05); up.rotation.x = -0.25; up.name = 'card'; drawer.add(up);
  }
  const DZ0 = 287.2, DZ1 = 287.6; let drawT = 9;
  addL(drawer, -124.6, Y2 + 0.96, DZ0);
  FUN.cards = (game) => {
    const seen = fl('lib-cards'), fresh = []; for (let k = 0; k < CARDS.length; k++) if (!(seen >> k & 1)) fresh.push(k);
    const k = fresh.length && Math.random() < 0.75 ? fresh[Math.floor(Math.random() * fresh.length)] : Math.floor(Math.random() * CARDS.length);
    const isNew = !(seen >> k & 1), now = seen | (1 << k), n = bits(now), a = snd(game);
    drawT = 0; if (a) a.tick();
    if (isNew) { setF('lib-cards', now); if (n === CARDS.length) { if (a) a.success(); give(game, 15, 'Every card in the catalog'); } else give(game, 1, 'A new catalog card'); }
    game.hud.toast(isNew ? `Catalog card ${n} of ${CARDS.length}` : 'A card you know', CARDS[k] + (isNew && n === CARDS.length ? ' That is the whole drawer: you have read the catalog.' : ''), 5200);
  };

  // ---- 4. the microfilm reader outside Room 246: crank through old front pages
  const REELS = [
    ['1867', 'A NEW UNIVERSITY FOR ILLINOIS', 'The state charters an industrial university between two prairie towns. Classes start next spring.'],
    ['1885', 'A NEW NAME', 'Illinois Industrial University becomes the University of Illinois. Stationery budget under review.'],
    ['1911', 'LINCOLN HALL OPENS', 'A new hall for the humanities faces the Quad, with a certain bronze nose inside.'],
    ['1924', 'STADIUM DEDICATED', 'Memorial Stadium is dedicated against Michigan. Red Grange makes the afternoon memorable.'],
    ['1920s', 'THE NEW LIBRARY', 'Its reading room runs as long as a football field. Whispering now mandatory.'],
    ['1952', 'ILLIAC RUNS', "The university's own electronic computer goes to work. It fills a room and hums."],
    ['1969', 'A LIBRARY GOES UNDERGROUND', 'The Undergraduate Library opens below the lawn, so it never shades the Morrow Plots.'],
    ['1993', 'A BROWSER CALLED MOSAIC', 'Out of the supercomputing center comes a way to see pictures on the web.'],
    ['TODAY', 'STUDENT FINDS MICROFILM', 'Cranks reader all the way through, reports feeling like a detective.'],
  ];
  const film = canvasMesh(0.76, 0.57, 384, 288, 1.25); let filmK = -1, filmT = 9;
  const drawFilm = (k, blur) => {
    const g = film.g, w = film.w, h = film.h; g.fillStyle = '#d9cfb4'; g.fillRect(0, 0, w, h);
    if (blur) { for (let i = 0; i < 26; i++) { g.fillStyle = `rgba(60,50,35,${0.15 + (i * 37 % 10) / 30})`; g.fillRect(0, (i * 53 + blur * 31) % h, w, 3 + i % 5); } }
    else if (k < 0) { g.fillStyle = '#3a3226'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `700 30px ${SERIF}`; g.fillText('THE DAILY ILLINI', w / 2, 110); g.font = `500 20px ${SERIF}`; g.fillText('on microfilm: turn the crank', w / 2, 160); }
    else {
      const [yr, hd, tx] = REELS[k]; g.fillStyle = '#2a241a'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.font = `700 24px ${SERIF}`; g.fillText('THE DAILY ILLINI', w / 2, 24); g.fillRect(14, 42, w - 28, 2); g.font = `500 14px ${SERIF}`; g.fillText(yr, w / 2, 56); g.fillRect(14, 68, w - 28, 1);
      g.font = `800 25px ${SERIF}`; let p = 25; while (g.measureText(hd).width > w - 30 && p > 12) { p -= 1; g.font = `800 ${p}px ${SERIF}`; } g.fillText(hd, w / 2, 96);
      g.font = `500 17px ${SERIF}`; const yy = wrap(g, tx, w / 2, 130, w - 44, 22);
      g.fillStyle = 'rgba(42,36,26,0.45)'; for (let c = 0; c < 3; c++) for (let r = 0; r * 9 + yy + 6 < h - 10; r++) g.fillRect(18 + c * 118, yy + 6 + r * 9, 104 - (r * 7 + c * 13) % 30, 3);
    }
    g.fillStyle = 'rgba(0,0,0,0.12)'; g.fillRect(0, 0, w, 6); g.fillRect(0, h - 6, w, 6); film.tx.needsUpdate = true;
  };
  drawFilm(-1, 0);
  const reelM = new THREE.MeshStandardMaterial({ color: '#2b2b2e', roughness: 0.5, metalness: 0.4 });
  const spokeM = new THREE.MeshStandardMaterial({ color: '#c9c4b6', roughness: 0.6 });
  const reels = [-0.58, 0.58].map(dx => { const me = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.03, 18), reelM); me.rotation.x = PI / 2; const gp = new THREE.Group(); gp.add(me); for (const a of [0, PI / 3, -PI / 3]) { const sp = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.022, 0.034), spokeM); sp.rotation.z = a; gp.add(sp); } return addL(gp, -149.4 + dx, Y2 + 0.99, 254.93, 0); });
  {
    const y = Y2, x = -149.4;
    ik.box('wood', x - 0.75, y + 0.7, 254.3, x + 0.75, y + 0.75, 255.05, { color: C.oak }); for (const dx of [-0.7, 0.66]) ik.box('wood', x + dx, y, 254.3, x + dx + 0.05, y + 0.7, 255.05, { color: C.oakD });
    ik.box('wood', x - 0.75, y + 0.1, 254.3, x + 0.75, y + 0.7, 254.34, { color: C.oakD }); ik.solidBox(x - 0.78, 254.2, x + 0.78, 255.08, y, y + 1.6);
    ik.box('plastic', x - 0.72, y + 0.75, 254.32, x + 0.72, y + 0.86, 255.0, { color: '#55585c' });                       // the base
    ik.box('plastic', x - 0.44, y + 0.86, 254.32, x + 0.44, y + 1.72, 254.84, { color: '#3d4044' });                       // the hood
    ik.box('plastic', x - 0.46, y + 1.66, 254.32, x + 0.46, y + 1.75, 254.94, { color: '#2e3033' });
    ik.tube('metal', [x + 0.72, y + 0.81, 254.9], [x + 0.82, y + 0.81, 254.9], 0.012, 5); ik.geo(BRASS, new THREE.SphereGeometry(0.028, 8, 6), x + 0.84, y + 0.81, 254.9); for (const dx of [-0.58, 0.58]) ik.tube('metal', [x + dx, y + 0.86, 254.9], [x + dx, y + 0.97, 254.9], 0.012, 5);
    panel(SIGN, A.film, x, y + 2.35, 254.32, 1.5, 0.375, 0);
  }
  addL(film.me, -149.4, Y2 + 1.27, 254.85, 0);
  ik.spot('library-microfilm', -149.4, 255.75, 'Crank the microfilm', (game) => FUN.film(game), { y: Y2, r: 1.4 });
  FUN.film = (game) => {
    if (filmT < 0.7) return;
    filmK = (filmK + 1) % REELS.length; filmT = 0;
    const seen = fl('lib-film'), now = seen | (1 << filmK), a = snd(game); if (a) { a.tick(); setTimeout(() => a.tick(), 140); setTimeout(() => a.tick(), 300); }
    const [yr, hd, tx] = REELS[filmK];
    if (now !== seen) { setF('lib-film', now); if (bits(now) === REELS.length) setTimeout(() => { give(game, 10, 'Microfilm marathon'); }, 900); }
    game.hud.toast(`Reel ${filmK + 1} of ${REELS.length}: ${yr}`, hd + '. ' + tx, 5600);
  };

  // ---- 5. the treasures of the Rare Book & Manuscript Library, behind glass by Room 346
  const RARE = [
    ['A leaf printed before 1501', 'From the cradle years of printing. The library keeps more than a thousand books this old, each handled with clean, dry hands.'],
    ["A poet's working drafts", 'Carl Sandburg crossed out more than he kept. His papers came home to Illinois; the crossings-out are the best part.'],
    ['Letters from Paris', 'Marcel Proust wrote thousands of letters. A great many of them ended up here, in a town he never saw.'],
    ["A storyteller's notebooks", 'H. G. Wells planned invasions from Mars in tidy handwriting. His papers fill shelf after shelf of this library.'],
  ];
  const RX = [-145.2, -144.2, -143.2, -142.2], RZ = 259.35;
  {
    const y = Y3, x0 = -146.0, x1 = -141.2, z0 = 258.6, z1 = 261.6;
    slab('carpet', x0, z0, x1, z1, y, '#4a2f2a', { walk: false });
    ceil(x0, z0, x1, z1, y + 3.0, '#3a322c', 'paint');
    ik.box('paint', x0 - 0.1, y, z1, x1 + 0.1, y + 3.0, z1 + 0.1, { color: '#5a1f24' }); ik.box('paint', x0 - 0.1, y, z0, x0, y + 3.0, z1, { color: '#5a1f24' }); ik.box('paint', x1, y, z0, x1 + 0.1, y + 3.0, z1, { color: '#5a1f24' });
    cases('x', z1, -1, x0 + 0.1, x1 - 0.1, y, 2.6, 6);
    RX.forEach((x, k) => {
      ik.box('marble', x - 0.24, y, RZ - 0.24, x + 0.24, y + 0.95, RZ + 0.24, { color: '#e6dfd2' });
      ik.box('fabric', x - 0.21, y + 0.95, RZ - 0.21, x + 0.21, y + 0.97, RZ + 0.21, { color: '#5a1f24' });
      if (k === 0) { ik.box('paint', x - 0.15, y + 0.97, RZ - 0.11, x + 0.15, y + 0.99, RZ + 0.11, { color: '#4a2f1c' }); ik.box('paint', x - 0.14, y + 0.99, RZ - 0.1, x - 0.005, y + 1.015, RZ + 0.1, { color: '#efe4c6' }); ik.box('paint', x + 0.005, y + 0.99, RZ - 0.1, x + 0.14, y + 1.015, RZ + 0.1, { color: '#e9dcba' }); ik.box('paint', x - 0.12, y + 1.016, RZ - 0.07, x - 0.09, y + 1.018, RZ - 0.03, { color: '#a8322a' }); }
      else if (k === 1) { for (let j = 0; j < 4; j++) ik.box('paint', x - 0.13 + j * 0.02, y + 0.97 + j * 0.006, RZ - 0.1 + j * 0.015, x + 0.09 + j * 0.02, y + 0.976 + j * 0.006, RZ + 0.08 + j * 0.015, { color: j % 2 ? '#f1ead8' : '#e6dcc0' }); ik.tube('wood', [x + 0.1, y + 1.0, RZ - 0.12], [x + 0.16, y + 1.0, RZ + 0.1], 0.006, 5); }
      else if (k === 2) { for (let j = 0; j < 5; j++) ik.box('paint', x - 0.11, y + 0.97 + j * 0.01, RZ - 0.07, x + 0.11, y + 0.979 + j * 0.01, RZ + 0.07, { color: j % 2 ? '#dfe6ee' : '#f2ecdc' }); ik.box('paint', x - 0.115, y + 0.99, RZ - 0.012, x + 0.115, y + 1.025, RZ + 0.012, { color: '#2d4f88' }); }
      else { for (let j = 0; j < 3; j++) ik.box('paint', x - 0.14 + j * 0.1, y + 0.97, RZ - 0.09, x - 0.06 + j * 0.1, y + 1.0, RZ + 0.09, { color: ['#3a291c', '#2c4a2b', '#6c1d1d'][j] }); }
      ik.geo('glow', new THREE.SphereGeometry(0.035, 8, 6), x, y + 2.3, RZ - 0.1, { color: hc('#ffe6bc', 3.2) }); ik.tube(BRASS, [x, y + 3.0, RZ - 0.1], [x, y + 2.33, RZ - 0.1], 0.008, 4);
    });
    ik.box('wood', -145.92, y + 0.78, 258.24, -141.48, y + 0.85, 258.3, { color: C.oakD }); ik.box('wood', -145.92, y + 2.75, 258.24, -141.48, y + 2.83, 258.3, { color: C.oakD });
    for (const x of [-145.86, -141.54]) ik.box('wood', x - 0.06, y + 0.78, 258.24, x + 0.06, y + 2.83, 258.3, { color: C.oakD });
    panel(SIGN, A.rare, -143.7, y + 3.05, 258.29, 3.4, 0.425, PI);
    ik.tube(BRASS, [-145.8, y + 0.95, 257.95], [-141.6, y + 0.95, 257.95], 0.02, 8); for (const x of [-145.8, -143.7, -141.6]) ik.tube(BRASS, [x, y, 257.95], [x, y + 0.95, 257.95], 0.016, 6);
    ik.solidBox(-145.9, 257.85, -141.5, 258.3, y, y + 1.0);
  }
  const halo = addL(new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.012, 6, 28).rotateX(PI / 2), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.8, 1.4, 0.6) })), RX[0], Y3 + 1.12, RZ); halo.visible = false;
  let rareK = -1;
  ik.spot('library-treasures', -143.7, 257.3, 'Look at the treasures', (game) => FUN.rare(game), { y: Y3, r: 1.9 });
  FUN.rare = (game) => {
    rareK = (rareK + 1) % RARE.length; halo.visible = true; halo.position.set(RZ - OZ, Y3 + 1.12, OX - RX[rareK]);
    const seen = fl('lib-rare'), now = seen | (1 << rareK), a = snd(game); if (a) a.bell(880 + rareK * 110, 0.08);
    if (now !== seen) { setF('lib-rare', now); if (bits(now) === RARE.length) setTimeout(() => give(game, 10, 'Pencils only'), 900); }
    game.hud.toast(RARE[rareK][0], RARE[rareK][1], 6000);
  };

  // ---- every frame: which spots are live, the timers, the little animations
  let spW = null, spM = null;
  ik.onUpdate((dt, t, game, it) => {
    const P = game.player; if (!P) return;
    if (spW !== it.spotsW) { spW = it.spotsW; spM = new Map(); for (const s of spW) if (s.id) spM.set(s.id, s); }
    const px = P.pos.x, pz = P.pos.z, py = P.pos.y, inRoom = Math.abs(py - Y2) < 0.6 && px > -105.4 && px < -91.4 && pz > 245.9 && pz < 336;
    // the hunt
    for (let k = 0; k < BOOKS.length; k++) { const s = spM.get('library-book-' + k); if (s) s.r = hunt.on && hunt.left.has(k) ? 1.25 : -1; marks[k].visible = hunt.on && hunt.left.has(k); if (marks[k].visible) marks[k].scale.y = 1 + 0.12 * Math.sin(t * 5 + k); }
    { const s = spM.get('library-stacks'); if (s) s.label = hunt.on ? 'Check the call slip' : 'Take a call slip'; }
    if (hunt.on) { hunt.t += dt; hudSet(slip()); }
    // the quiet dash
    { const s = spM.get('library-quiet-dash'); if (s) s.r = hush.on ? -1 : 1.5; }
    if (hush.on) {
      hush.t += dt;
      const loud = (P.speed || 0) > 4.4;
      hush.noise = Math.max(0, Math.min(100, hush.noise + (loud ? 32 : -14) * dt));
      ring.scale.setScalar(1 + 0.08 * Math.sin(t * 4));
      const n = Math.round(hush.noise / 2) * 2, left = Math.max(0, QZ1 - pz);
      hudSet(`THE QUIET DASH<br>${hush.t.toFixed(1)} s of ${QPAR} · ${Math.round(left)} m to go<div style="margin-top:6px;height:9px;border-radius:5px;background:rgba(255,255,255,.22)"><div style="width:${n}%;height:100%;border-radius:5px;background:${n > 70 ? '#ff6b3d' : n > 40 ? '#ffc04d' : '#8fd18f'}"></div></div><span style="opacity:.75">noise ${n} of 100</span>`);
      if (hush.noise >= 100) hushEnd(game, 'loud');
      else if (!inRoom) hushEnd(game, 'left');
      else if (pz >= QZ1 - 0.6 && Math.abs(px + 98.4) < 2.6) hushEnd(game, 'done');
      else if (hush.t > QPAR + 20) hushEnd(game, 'done');
    } else if (inRoom && (P.speed || 0) > 5) {
      hush.shh -= dt; if (hush.shh <= 0) { hush.shh = 14; game.hud.toast('Shh', 'A reader glares over a stack of books. Room 200 is for walking.', 2600); }
    } else if (hush.shh > 0) hush.shh -= dt;
    // the catalog drawer: out, hold, back
    if (drawT < 4) { drawT += dt; const u = drawT < 0.35 ? drawT / 0.35 : drawT < 3.2 ? 1 : Math.max(0, 1 - (drawT - 3.2) / 0.5), e = u * u * (3 - 2 * u); drawer.position.x = DZ0 + (DZ1 - DZ0) * e - OZ; const c = drawer.getObjectByName('card'); if (c) c.position.y = 0.06 + 0.07 * e; }
    // the microfilm: reels spin and the page blurs past, then settles
    if (filmT < 2) { const was = filmT; filmT += dt; if (filmT < 0.6) { for (const r of reels) r.rotation.x += dt * 9; drawFilm(filmK, 1 + Math.floor(filmT * 20)); } else if (was < 0.6) drawFilm(filmK, 0); }
    if (halo.visible) halo.rotation.y += dt * 0.8;
  });
  if (I && I.on) I.on('exit', (e) => { if (!e || e.id === meta.id) { hush.on = false; hunt.on = false; ring.visible = false; hudOff(); } });

  // ------------------------------------------------------------------ point lights (the first three are kept on low quality)
  ik.light(-100.3, 4.0, 290.9, { color: '#ffdcae', k: 5, dist: 15 });
  ik.light(-98.4, 11.0, 268.0, { color: '#fff0d8', k: 7, dist: 30 });
  ik.light(-98.4, 11.0, 313.0, { color: '#fff0d8', k: 7, dist: 30 });
  ik.light(-112.2, 8.5, 290.9, { color: '#ffe0b4', k: 6, dist: 18 });
  ik.light(-126.0, 11.0, 291.0, { color: '#ffecd0', k: 6, dist: 20 });
  ik.light(-134.85, 3.4, 270.0, { color: '#fff1dc', k: 3.5, dist: 22 });
  ik.light(-134.85, 3.4, 312.0, { color: '#fff1dc', k: 3.5, dist: 22 });
  ik.light(-162.0, -1.2, 263.0, { k: 3.5, dist: 18 });

  // ------------------------------------------------------------------ people (world facing: (sin ry, cos ry))
  ik.npc(-134.4, 290.9, { pose: 'serve', ry: PI / 2, y: Y2, name: 'Librarian', say: ['Holds are on the shelf behind me, by last name.', 'Returns go in the slot. Yes, even the overdue ones.', 'The stacks are through the gate behind me. Take a call slip there and follow the flags on the range ends.', 'Microfilm is down the north corridor by 246. The treasures are upstairs, behind glass by 346.'] });
  const S = seats;
  const sit = (i, o = {}) => { const s = S[i]; if (s) ik.npc(s[0], s[1], { pose: o.pose || 'sit', ry: s[2], y: Y2, ...o }); };
  sit(5, { pose: 'read', name: 'Maya', say: ['Three hundred feet of reading room and someone still sits right next to me.', 'Look up. The ceiling alone is worth the walk from the Quad.'] });
  sit(30, { pose: 'read' }); sit(110, { pose: 'read' }); sit(171, { pose: 'read', name: 'Theo', say: ["Count the windows. Every one has a different printer's mark.", 'I came for one book. That was three hours ago.'] });
  ik.npc(-98.4, 262, { pose: 'walk', y: Y2, path: [[-98.4, 262], [-98.4, 318], [-97.9, 318], [-97.9, 262]], speed: 0.9 });
  ik.npc(-102.5, 288.0, { pose: 'walk', path: [[-102.5, 288.0], [-97.5, 288.0], [-97.5, 293.8], [-102.5, 293.8]], speed: 0.8 });
  ik.npc(-101.7, 283.7, { pose: 'stand', ry: PI, name: 'Visitor', say: ['Six presidents along these walls. They all look like they are about to assign reading.', 'Those chandeliers have been here longer than any of us.'] });
  ik.npc(-134.6, 256, { pose: 'walk', path: [[-134.6, 256], [-134.6, 326], [-135.2, 326], [-135.2, 256]], speed: 1.1 });
  ik.npc(-133.38, 305.3, { pose: 'sit', ry: -PI / 2 });
  ik.npc(-156.9, 268.0, { pose: 'stand', ry: -PI / 2, y: Y0 + 0.2, name: 'Instructor', say: ['Primary sources first, then the secondary literature. Write that down.', 'The library has it. The question is which of the forty libraries.'] });
  ik.npc(-168.6, 264.66, { pose: 'sit', ry: PI / 2, y: Y0 });
  ik.npc(-164.6, 265.45, { pose: 'type', ry: 0 });
  ik.npc(-138.7, 300, { pose: 'walk', y: Y3, path: [[-138.7, 262], [-138.7, 322], [-138.3, 322], [-138.3, 262]], speed: 1.0 });

  ik.npc(-152.9, 291.9, { pose: 'stand', ry: PI, y: Y2, name: 'Stacks page', say: ['Dewey, not Library of Congress. Yes, still. No, I do not make the rules.', 'North side runs 000 to 499, south side 500 to 999. Read the flags on the range ends.', 'If a book is not where it should be, somebody loved it and put it back wrong.'] });
  ik.npc(-158.9, 296.5, { pose: 'read', ry: PI / 2, y: Y2 });
  ik.npc(-147.0, 257.2, { pose: 'stand', ry: 0, y: Y3, name: 'Researcher', say: ['Pencils only in there. They take the pens at the door, politely.', 'Proust never set foot in Illinois. His letters did.'] });
  ik.npc(-146.2, 256.9, { pose: 'stand', ry: PI * 0.85, y: Y2, name: 'History major', say: ['Nine reels on that reader. I have cranked through all of them twice.', 'Old front pages are mostly weather and football. So are new ones.'] });
  // ------------------------------------------------------------------ exits at the real doors, and where each door puts you
  const EX = [[-91.0, 290.9, 0, 0], [-91.0, 284.15, 1, 0], [-91.0, 297.65, 2, 0], [-135.3, 245.05, 3, 0], [-135.1, 336.55, 4, 0], [-176.4, 255.9, 5, Y0]];
  for (const [x, z, k, yy] of EX) ik.exit(x, z, { r: k === 5 ? 1.1 : 1.45, door: k, y: yy });
  // the north-west door puts you on the first floor (room 146, at the head of STAIR2), so it can be left from there too (E only)
  ik.exit(-176.0, 257.4, { r: 1.0, door: 5, y: 0, auto: false, label: 'Leave Main Library (north-west door)' });
  const toL = (x, z) => [z - OZ, OX - x];
  const SP = [[-93.6, 290.9, -1, 0], [-93.6, 284.15, -1, 0], [-93.6, 297.65, -1, 0], [-135.3, 247.6, 0, 1], [-135.1, 334.0, 0, -1], [-175.3, 257.4, 0, 1]];
  const local = SP.map(([x, z, fx, fz]) => [...toL(x, z), Math.atan2(fx, fz) + PI / 2]);
  meta.doors.forEach((d, k) => { if (local[k]) d.local = local[k]; });
  if (I && I.doors) for (const d of I.doors) if (d.key === meta.id && local[d.door]) d.local = local[d.door];

  // ------------------------------------------------------------------ into the kit's local frame (door 0 faces east: local x = z - OZ, local z = OX - x)
  {
    const P2 = ([x, z]) => [z - OZ, OX - x];
    for (const B of ik.buckets.values()) {
      const p = B.p, nn = B.n;
      for (let i = 0; i < p.length; i += 3) { const x = p[i], z = p[i + 2]; p[i] = z - OZ; p[i + 2] = OX - x; const a = nn[i], c = nn[i + 2]; nn[i] = c; nn[i + 2] = -a; }
    }
    const b = new THREE.Box3(), v = new THREE.Vector3();
    for (const B of ik.buckets.values()) for (let i = 0; i < B.p.length; i += 3) b.expandByPoint(v.set(B.p[i], B.p[i + 1], B.p[i + 2]));
    ik.bounds = b;
    for (const s2 of ik.solids) s2.ring = s2.ring.map(P2);
    for (const f of ik.floors) f.ring = f.ring.map(P2);
    for (const c of ik.ceilings) c.ring = c.ring.map(P2);
    ik.ramps = ik.ramps.map(r => r.axis === 'x'
      ? { x0: r.z0 - OZ, x1: r.z1 - OZ, z0: OX - r.x1, z1: OX - r.x0, axis: 'z', neg: !r.neg, y0: r.y0, y1: r.y1 }
      : { x0: r.z0 - OZ, x1: r.z1 - OZ, z0: OX - r.x1, z1: OX - r.x0, axis: 'x', neg: r.neg, y0: r.y0, y1: r.y1 });
    for (const L of ik.lights) [L.x, L.z] = P2([L.x, L.z]);
    for (const s2 of ik.spots) [s2.x, s2.z] = P2([s2.x, s2.z]);
    for (const e of ik.exits) [e.x, e.z] = P2([e.x, e.z]);
    for (const n of ik.npcs) { [n.x, n.z] = P2([n.x, n.z]); n.ry += PI / 2; if (n.path) n.path = n.path.map(P2); }
  }
}
