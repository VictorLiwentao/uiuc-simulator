// Gies Memorial Stadium (1923, Holabird & Roche; west suites tower 2008).
// Massing from OSM r1952939 (stands, field opening in `holes`) and w1095269530 (south video board).
// Reference photos (Wikimedia Commons): west colonnade + suites from street level, the west facade from the
// NW at golden hour, a drone view from the north, a panorama from the west suites, the 2013 suites from the field
// and the back of the south video board.
// Layout: red-brick plinth with arched limestone gates, limestone stylobate, a long Tuscan colonnade (one row,
// pilasters on the loggia back wall), entablature + brick attic; limestone end pylons; four brick corner towers
// with limestone pilasters, roundels and urns; west side carries the glass-and-white suites/press box block with
// the "ILLINI" frame; east side has a steep upper deck; 2008 white-framed north structure; single-deck south
// horseshoe; video board on concrete legs south of the horseshoe; turf field with orange end zones.
import { doorAt } from './door-kit.js';
import { raisedStrip } from '../surface.js';

export const meta = {
  name: 'Memorial Stadium',
  osm: ['r1952939', 'w1095269530'],
  flyover: { r: 190, h: 70, y: 12, a0: 0.6 },
};

export function* build(kit) {
  const T = kit.THREE;
  const group = new T.Group();
  const fp = kit.footprint('r1952939');
  if (!fp) return { object: group };
  const P = kit.PALETTE;

  // ---------------------------------------------------------------- materials (5 meshes)
  const M = {
    brick: kit.material({ color: '#763828', kind: 0 }),
    lime: kit.material({ color: P.limestone, kind: 1 }),
    // light at ground (field paint), grey seating/structure from 1.5 m up
    conc: kit.material({ color: '#e9e5dc', top: '#b3afa7', y0: 0.3, y1: 1.5, kind: 2 }),
    glass: kit.material({ color: P.glass, kind: 4 }),
    // turf green at field level, Illini orange for anything raised above 12 cm (end zones, logos, letters)
    field: kit.material({ color: '#3b7a2f', top: '#e2591a', y0: 0.21, y1: 0.22, kind: 2, rough: 0.95 }),
  };
  const G = { brick: [], lime: [], conc: [], glass: [], field: [] };
  const R = { brick: [], lime: [], conc: [], glass: [], field: [] }; // raw triangle soups

  // ---------------------------------------------------------------- helpers
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  function quad(m, a, b, c, d, hint) {
    const n = cross(sub(b, a), sub(c, a));
    if (dot(n, hint) < 0) R[m].push(...a, ...c, ...b, ...a, ...d, ...c);
    else R[m].push(...a, ...b, ...c, ...a, ...c, ...d);
  }
  // frame along a line A->B; n = horizontal normal pointing away from (rx, rz)
  function frame(ax, az, bx, bz, rx, rz) {
    const L = Math.hypot(bx - ax, bz - az), u = [(bx - ax) / L, (bz - az) / L];
    let n = [-u[1], u[0]];
    if ((ax - rx) * n[0] + (az - rz) * n[1] < 0) n = [-n[0], -n[1]];
    return { ax, az, u, n, L };
  }
  const at = (F, s, o) => [F.ax + F.u[0] * s + F.n[0] * o, F.az + F.u[1] * s + F.n[1] * o];
  const ang = (F) => Math.atan2(-F.u[1], F.u[0]);
  // box in frame coords: s along, o outward (positive = away from the reference point), y up
  function fbox(m, F, s0, s1, o0, o1, y0, y1) {
    const [x, z] = at(F, (s0 + s1) / 2, (o0 + o1) / 2);
    G[m].push(kit.box(s1 - s0, y1 - y0, o1 - o0, x, y0, z, ang(F)));
  }
  const fpoly = (F, s0, s1, o0, o1) => [at(F, s0, o0), at(F, s1, o0), at(F, s1, o1), at(F, s0, o1)];
  // place a flat XY-plane geometry (facing +z) on the frame plane at (s, o, y), facing outward
  function placeFlat(geo, F, s, o, y) {
    let U = new T.Vector3(F.u[0], 0, F.u[1]);
    const Y = new T.Vector3(0, 1, 0), N = new T.Vector3(F.n[0], 0, F.n[1]);
    if (new T.Vector3().crossVectors(U, Y).dot(N) < 0) U = U.negate();
    geo.applyMatrix4(new T.Matrix4().makeBasis(U, Y, N));
    const [x, z] = at(F, s, o);
    return geo.translate(x, y, z);
  }
  function archRing(r1, r2, depth) {
    const sh = new T.Shape();
    sh.absarc(0, 0, r2, 0, Math.PI, false);
    sh.absarc(0, 0, r1, Math.PI, 0, true);
    return new T.ExtrudeGeometry(sh, { depth, bevelEnabled: false, curveSegments: 8 });
  }
  // arched gate on a wall whose face is at o = ob
  function gate(F, s, ob = 0) {
    // a pair of glazed doors down to the ground, 2 to 5 cm in front of the stone base that runs along behind them
    const [dx, dz] = at(F, s, ob + 0.17);
    doorAt({ w: 2.4, h: 3.3, leaf: 2.35, pull: 'bar' }, { x: dx, z: dz, nx: F.n[0], nz: F.n[1] }, (role, g) => G[role === 'glass' ? 'glass' : role === 'pull' ? 'brick' : 'conc'].push(g));
    fbox('glass', F, s - 1.2, s + 1.2, ob - 0.02, ob + 0.04, 3.3, 4.4);           // the light over them
    fbox('lime', F, s - 1.75, s - 1.2, ob, ob + 0.32, 0, 4.4);                    // jambs
    fbox('lime', F, s + 1.2, s + 1.75, ob, ob + 0.32, 0, 4.4);
    fbox('lime', F, s - 1.2, s + 1.2, ob, ob + 0.28, 3.25, 3.5);                  // transom bar
    fbox('lime', F, s - 2.05, s + 2.05, ob, ob + 0.55, 4.4, 4.85);                // hood
    fbox('lime', F, s - 1.9, s + 1.9, ob, ob + 0.4, 4.25, 4.4);
    fbox('glass', F, s - 1.1, s + 1.1, ob - 0.02, ob + 0.04, 4.85, 6.3);          // fanlight
    fbox('lime', F, s - 1.45, s - 1.1, ob, ob + 0.2, 4.85, 6.3);
    fbox('lime', F, s + 1.1, s + 1.45, ob, ob + 0.2, 4.85, 6.3);
    G.glass.push(placeFlat(new T.CircleGeometry(1.1, 10, 0, Math.PI), F, s, ob + 0.04, 6.3));
    G.lime.push(placeFlat(archRing(1.1, 1.45, 0.22), F, s, ob, 6.3));
    fbox('lime', F, s - 0.25, s + 0.25, ob, ob + 0.3, 7.25, 7.85);                // keystone
  }
  const SASH = {};
  function windowAt(F, s, y0 = 1.8, y1 = 4.3, w = 0.9, ob = 0) {
    fbox('glass', F, s - w / 2, s + w / 2, ob - 0.02, ob + 0.05, y0, y1);
    fbox('lime', F, s - w / 2 - 0.15, s + w / 2 + 0.15, ob, ob + 0.16, y0 - 0.18, y0);
    // a light sash 2 cm in front of the glass: frame, middle bar and one rail
    const k = `${w} ${(y1 - y0).toFixed(3)}`, H = y1 - y0, m = H * 0.62, a = w / 2 + 0.01;
    if (!SASH[k]) {
      const r = (S, u0, v0, u1, v1) => { S.moveTo(u0, v0); S.lineTo(u1, v0); S.lineTo(u1, v1); S.lineTo(u0, v1); S.closePath(); return S; };
      const sh = r(new T.Shape(), -a, 0, a, H + 0.01);
      for (const [u0, u1] of [[0.07 - a, -0.03], [0.03, a - 0.07]]) for (const [v0, v1] of [[0.07, m - 0.035], [m + 0.035, H - 0.07]]) sh.holes.push(r(new T.Path(), u0, v0, u1, v1));
      SASH[k] = new T.ShapeGeometry(sh);
    }
    G.conc.push(placeFlat(SASH[k].clone(), F, s, ob + 0.07, y0));
  }

  const FC = [-745.2, 890]; // field centre (reference for outward normals)

  // ---------------------------------------------------------------- field opening ring (from fp.holes[0])
  // straight sides of the opening, closed at the south by a shallow arc (the horseshoe), north edge straight
  const arcC = [-744.75, 925.4], arcR = 48.0;
  const inner = [[-783.7, 822.9], [-707.6, 822.3]];
  {
    const aE = Math.atan2(954.5 - arcC[1], -706.9 - arcC[0]), aW = Math.atan2(955.3 - arcC[1], -782.6 - arcC[0]);
    const n = 14;
    for (let i = 0; i <= n; i++) { const a = aE + (aW - aE) * i / n; inner.push([arcC[0] + arcR * Math.cos(a), arcC[1] + arcR * Math.sin(a)]); }
  }
  const NI = inner.length;
  // edge outward normals and miter vectors
  const eN = [];
  for (let i = 0; i < NI; i++) {
    const a = inner[i], b = inner[(i + 1) % NI];
    const F = frame(a[0], a[1], b[0], b[1], FC[0], FC[1]);
    eN.push(F.n);
  }
  const miter = inner.map((p, i) => {
    const n1 = eN[(i - 1 + NI) % NI], n2 = eN[i];
    let m = [n1[0] + n2[0], n1[1] + n2[1]]; const l = Math.hypot(m[0], m[1]); m = [m[0] / l, m[1] / l];
    const k = 1 / (m[0] * n2[0] + m[1] * n2[1]);
    return [m[0] * k, m[1] * k];
  });
  const off = (i, d) => [inner[i][0] + miter[i][0] * d, inner[i][1] + miter[i][1] * d];

  // ---------------------------------------------------------------- lower bowl (continuous, 24 rows)
  const NR = 24, DD = 22 / NR, RISE = 9.2 / (NR - 1), Y0 = 1.2;
  const prof = [{ v: true, d: 0, y0: 0, y1: Y0 }];
  for (let r = 0; r < NR; r++) {
    const y = Y0 + r * RISE;
    prof.push({ v: false, d0: r * DD, d1: (r + 1) * DD, y });
    if (r < NR - 1) prof.push({ v: true, d: (r + 1) * DD, y0: y, y1: y + RISE });
  }
  // the players' tunnel on the west side (its door is src/interiors/memorial-stadium.js, at (-783.2, 879.6) on this
  // field wall): the six lowest rows are cut away over a turf trench 6 m wide, and the portal opens at the back of it
  // under row seven, 4.4 m wide and 3 m high, in a limestone frame with an orange band
  const TUN = (() => {
    const i = NI - 1, a = inner[i], b = inner[0], F = frame(a[0], a[1], b[0], b[1], FC[0], FC[1]);
    const st = (-783.2 - a[0]) * F.u[0] + (879.6 - a[1]) * F.u[1];
    return { i, F, st, s0: st - 3.0, s1: st + 3.0, K: 6, D: 6 * DD, OW: 2.2, OH: 3.0, LT: 7.0 };
  })();
  for (let i = 0; i < NI; i++) {
    const j = (i + 1) % NI, n = eN[i];
    const cut = i === TUN.i ? TUN : null, Pc = (s, d) => [inner[i][0] + TUN.F.u[0] * s + n[0] * d, inner[i][1] + TUN.F.u[1] * s + n[1] * d];
    for (const p of prof) {
      if (p.v) {
        const A = off(i, p.d), B = off(j, p.d);
        if (cut && p.d < cut.D - 1e-6) {
          const Pa = Pc(cut.s0, p.d), Pb = Pc(cut.s1, p.d);
          quad('conc', [A[0], p.y0, A[1]], [Pa[0], p.y0, Pa[1]], [Pa[0], p.y1, Pa[1]], [A[0], p.y1, A[1]], [-n[0], 0, -n[1]]);
          quad('conc', [Pb[0], p.y0, Pb[1]], [B[0], p.y0, B[1]], [B[0], p.y1, B[1]], [Pb[0], p.y1, Pb[1]], [-n[0], 0, -n[1]]);
        } else quad('conc', [A[0], p.y0, A[1]], [B[0], p.y0, B[1]], [B[0], p.y1, B[1]], [A[0], p.y1, A[1]], [-n[0], 0, -n[1]]);
      } else {
        const A0 = off(i, p.d0), B0 = off(j, p.d0), A1 = off(i, p.d1), B1 = off(j, p.d1);
        if (cut && p.d0 < cut.D - 1e-6) {
          const Pa0 = Pc(cut.s0, p.d0), Pa1 = Pc(cut.s0, p.d1), Pb0 = Pc(cut.s1, p.d0), Pb1 = Pc(cut.s1, p.d1);
          quad('conc', [A0[0], p.y, A0[1]], [Pa0[0], p.y, Pa0[1]], [Pa1[0], p.y, Pa1[1]], [A1[0], p.y, A1[1]], [0, 1, 0]);
          quad('conc', [Pb0[0], p.y, Pb0[1]], [B0[0], p.y, B0[1]], [B1[0], p.y, B1[1]], [Pb1[0], p.y, Pb1[1]], [0, 1, 0]);
        } else quad('conc', [A0[0], p.y, A0[1]], [B0[0], p.y, B0[1]], [B1[0], p.y, B1[1]], [A1[0], p.y, A1[1]], [0, 1, 0]);
      }
    }
  }
  {
    const { F, st, s0, s1, K, D, OW, OH, LT } = TUN, a = st - OW, b = st + OW;
    // trench sides: a concrete parapet stepping up with the rows on either side
    for (let k = 0; k < K; k++) {
      const y = Y0 + k * RISE + 0.95;
      fbox('conc', F, s0 - 0.28, s0, k * DD, (k + 1) * DD + (k === K - 1 ? 0 : 0.001), 0, y);
      fbox('conc', F, s1, s1 + 0.28, k * DD, (k + 1) * DD + (k === K - 1 ? 0 : 0.001), 0, y);
    }
    // turf in the trench and on into the tunnel
    fbox('field', F, s0, s1, 0, D, 0, 0.2);
    fbox('field', F, a, b, D, D + LT, 0, 0.2);
    // portal wall either side of the opening, limestone jambs and lintel, the orange band
    fbox('conc', F, s0, a - 0.35, D, D + 0.3, 0, Y0 + (K - 1) * RISE);
    fbox('conc', F, b + 0.35, s1, D, D + 0.3, 0, Y0 + (K - 1) * RISE);
    fbox('lime', F, a - 0.35, a, D - 0.15, D + 0.3, 0, OH);
    fbox('lime', F, b, b + 0.35, D - 0.15, D + 0.3, 0, OH);
    fbox('lime', F, a - 0.5, b + 0.5, D - 0.18, D + 0.3, OH, OH + 0.62);
    fbox('field', F, a - 0.5, b + 0.5, D - 0.2, D - 0.17, OH + 0.22, OH + 0.38);
    // the tunnel: walls, ceiling, and a dark far end where it turns toward the locker room
    fbox('conc', F, a - 0.3, a, D + 0.3, D + LT, 0, OH);
    fbox('conc', F, b, b + 0.3, D + 0.3, D + LT, 0, OH);
    fbox('conc', F, a - 0.3, b + 0.3, D + 0.3, D + LT, OH, OH + 0.25);
    fbox('glass', F, a, b, D + LT - 0.12, D + LT, 0.2, OH);
    for (const s of [a + 0.02, b - 0.06]) fbox('glass', F, s, s + 0.04, D + 3.2, D + LT - 0.12, 0.2, OH);   // dark tile on the deep end
  }
  const yRow = (d) => Y0 + Math.min(NR - 1, Math.floor(d / DD)) * RISE;
  function vom(F, s, d0, depth = 4.6) {
    const y = yRow(d0) - 0.05;
    fbox('glass', F, s - 1.3, s + 1.3, d0, d0 + depth, y, y + 2.35);
    fbox('conc', F, s - 1.6, s - 1.3, d0, d0 + depth, y, y + 2.5);
    fbox('conc', F, s + 1.3, s + 1.6, d0, d0 + depth, y, y + 2.5);
  }
  // vomitories: straight edges (0: north, 1: east, last: west) and across pairs of arc segments
  {
    const edge = (i) => { const a = inner[i], b = inner[(i + 1) % NI]; return frame(a[0], a[1], b[0], b[1], FC[0], FC[1]); };
    const Fn = edge(0), Fe = edge(1), Fw = edge(NI - 1);
    for (const s of [19, 38, 57]) vom(Fn, s, 11);
    for (let s = 16; s < Fe.L - 10; s += 17) vom(Fe, s, 13.5);
    for (let s = 16; s < Fw.L - 10; s += 17) vom(Fw, s, 13.5);
    for (const j of [3, 6, 9, 12]) {
      const a = inner[j], b = inner[j + 2]; const F = frame(a[0], a[1], b[0], b[1], FC[0], FC[1]);
      vom(F, F.L / 2, 10);
    }
  }

  // ---------------------------------------------------------------- concourse deck at the top of the bowl
  const B22 = inner.map((_, i) => off(i, 21.9));
  G.conc.push(kit.extrude(kit.offset(fp.outer, -0.3), 9.9, 10.38, [B22]));

  // ---------------------------------------------------------------- frames
  const W = frame(-783.7, 822.9, -782.6, 955.3, FC[0], FC[1]);   // west inner edge, n -> west
  const E = frame(-707.6, 822.3, -706.9, 953.7, FC[0], FC[1]);   // east inner edge, n -> east
  const FW = frame(-844.8, 828.4, -842.1, 945.7, FC[0], FC[1]);  // west facade line
  const FE = frame(-649.2, 825.0, -647.8, 942.4, FC[0], FC[1]);  // east facade line

  // ---------------------------------------------------------------- corner towers
  const towers = [
    { b: [-843.2, -808.5, 809.2, 828.4], f: 'NW', sky: true },
    { b: [-684.0, -649.5, 790.4, 824.8], f: 'NE', sky: true },
    { b: [-842.4, -812.0, 945.8, 957.3], f: 'W', sky: false, low: true },
    { b: [-840.6, -812.0, 957.3, 975.4], f: 'SW', sky: false },
    { b: [-676.8, -648.6, 954.0, 973.0], f: 'SE', sky: false },
  ];
  const TH = 21.0;
  yield;
  for (const t of towers) {
    const [x0, x1, z0, z1] = t.b, w = x1 - x0, d = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    G.brick.push(kit.box(w, TH, d, cx, 0, cz));
    G.lime.push(kit.box(w + 0.24, 1.0, d + 0.24, cx, 0, cz));
    G.lime.push(kit.box(w + 0.16, 0.25, d + 0.16, cx, 8.55, cz));
    G.lime.push(kit.box(w + 0.6, 0.85, d + 0.6, cx, 9.6, cz));
    G.lime.push(kit.box(w + 0.7, 0.9, d + 0.7, cx, 18.1, cz));
    G.lime.push(kit.box(w + 1.6, 0.45, d + 1.6, cx, 19.0, cz));
    G.lime.push(kit.box(w + 0.3, 0.3, d + 0.3, cx, TH, cz));
    G.conc.push(kit.box(w - 0.6, 0.04, d - 0.6, cx, TH + 0.3, cz));
    for (const [ux, uz] of [[x0 + 0.7, z0 + 0.7], [x1 - 0.7, z0 + 0.7], [x0 + 0.7, z1 - 0.7], [x1 - 0.7, z1 - 0.7]]) {
      G.lime.push(kit.cyl(0.22, 0.42, 0.9, ux, TH + 0.3, uz, 8));
      G.lime.push(kit.cyl(0.32, 0.22, 0.5, ux, TH + 1.2, uz, 8));
    }
    if (t.sky) G.glass.push(new T.ConeGeometry(Math.min(w, d) * 0.28, 2.4, 4).rotateY(Math.PI / 4).translate(cx, TH + 0.34 + 1.2, cz));
    if (t.low) continue;
    // detailed exterior faces
    const faces = [];
    if (t.f.includes('N')) faces.push(frame(x0, z0, x1, z0, cx, cz));
    if (t.f.includes('S')) faces.push(frame(x0, z1, x1, z1, cx, cz));
    if (t.f.includes('W')) faces.push(frame(x0, z0, x0, z1, cx, cz));
    if (t.f.includes('E')) faces.push(frame(x1, z0, x1, z1, cx, cz));
    for (const F of faces) {
      const L = F.L, nb = Math.max(2, Math.min(5, Math.floor((L - 10) / 4.4))), s0 = L / 2 - nb * 2.2;
      for (let i = 0; i <= nb; i++) fbox('lime', F, s0 + i * 4.4 - 0.5, s0 + i * 4.4 + 0.5, 0, 0.3, 10.45, 18.1);
      for (let i = 0; i < nb; i++) windowAt(F, s0 + i * 4.4 + 2.2, 11.4, 16.9, 2.4);
      // roundels on the plain brick ends
      for (const s of [s0 / 2, L - s0 / 2]) if (s0 > 2.5) {
        const [rx, rz] = at(F, s, 0.06);
        G.lime.push(new T.CylinderGeometry(0.6, 0.6, 0.16, 10).rotateX(Math.PI / 2).rotateY(Math.atan2(F.n[0], F.n[1])).translate(rx, 16.9, rz));
        windowAt(F, s, 11.6, 15.2, 0.9);
      }
      gate(F, L / 2);
      for (const ds of [6.5, 10.5]) if (L / 2 - ds > 2) { windowAt(F, L / 2 - ds); windowAt(F, L / 2 + ds); }
    }
    kit.collideBox(cx, cz, w + 0.6, d + 0.6, 0, TH);
  }

  // ---------------------------------------------------------------- colonnade facades (west and east)
  function facade(F, a0, a1, a2, a3, roofIn = 6.8) {
    fbox('brick', F, a0, a3, -2.2, 0, 0, 9.65);                      // plinth
    fbox('lime', F, a0, a3, -0.3, 0.12, 0, 1.0);                      // base course
    fbox('lime', F, a0, a3, -0.2, 0.08, 8.55, 8.8);                   // string course
    fbox('lime', F, a1, a2, -3.7, 0.3, 9.65, 10.45);                  // stylobate
    const cols = [];
    for (let s = a1 + 1.65; s < a2 - 0.5; s += 3.3) cols.push(s);
    for (const s of cols) {
      const [x, z] = at(F, s, -1.0);
      G.lime.push(kit.box(1.2, 0.3, 1.2, x, 10.45, z, ang(F)));
      G.lime.push(kit.cyl(0.5, 0.56, 0.25, x, 10.75, z, 10, true));
      G.lime.push(kit.cyl(0.41, 0.48, 5.0, x, 11.0, z, 10, true));
      G.lime.push(kit.cyl(0.56, 0.42, 0.3, x, 16.0, z, 10, true));
      G.lime.push(kit.box(1.25, 0.25, 1.25, x, 16.3, z, ang(F)));
      fbox('lime', F, s - 0.45, s + 0.45, -3.25, -3.05, 10.45, 16.55); // pilaster on the loggia wall
    }
    for (let k = 0; k < cols.length - 1; k++) fbox('glass', F, cols[k] + 0.55, cols[k + 1] - 0.55, -3.3, -3.24, 10.45, 14.8);
    fbox('brick', F, a1, a2, -3.85, -3.25, 10.45, 16.55);             // loggia back wall
    fbox('glass', F, a1, a2, -1.04, -0.96, 11.3, 11.4);               // railing
    fbox('lime', F, a1, a2, -3.9, 0.35, 16.55, 17.15);                // architrave
    fbox('brick', F, a1, a2, -3.9, 0.22, 17.15, 17.85);               // frieze
    fbox('lime', F, a1, a2, -1.0, 0.55, 17.85, 18.0);                 // bed mould
    fbox('lime', F, a1, a2, -1.2, 0.95, 18.0, 18.45);                 // cornice
    fbox('brick', F, a1, a2, -3.9, 0.1, 18.45, 20.0);                 // attic
    fbox('lime', F, a1, a2, -4.0, 0.25, 20.0, 20.3);                  // coping
    fbox('conc', F, a0, a3, -roofIn, -3.8, 19.9, 20.12);              // roof behind the attic
    // end pylons
    for (const [p0, p1] of [[a0, a1], [a2, a3]]) {
      fbox('lime', F, p0, p1, -4.2, 0.6, 0, 20.9);
      fbox('lime', F, p0 - 0.2, p1 + 0.2, -4.4, 0.75, 0, 1.0);
      fbox('lime', F, p0 - 0.3, p1 + 0.3, -4.4, 1.05, 18.0, 18.5);
      fbox('lime', F, p0, p1, -4.2, 0.75, 20.9, 21.3);
      fbox('glass', F, (p0 + p1) / 2 - 0.7, (p0 + p1) / 2 + 0.7, 0.6, 0.64, 9.2, 16.4); // tall slot window
      gate(F, (p0 + p1) / 2, 0.6);
      kit.collidePoly(fpoly(F, p0 - 0.3, p1 + 0.3, -4.4, 1.1), 21);
    }
    // gates every fourth bay, windows in the others
    for (let k = 0; k < cols.length - 1; k++) {
      const s = (cols[k] + cols[k + 1]) / 2;
      if (k % 4 === 1) gate(F, s); else windowAt(F, s);
    }
  }
  facade(FW, 0, 6.6, 112.6, 117.6);
  yield;
  facade(FE, 0, 11.6, 117.4, 128.9, 11.8);

  // ---------------------------------------------------------------- west: club level, upper seats, suites block
  {
    const S0 = 5.4, S1 = 123.2, F = W;
    fbox('brick', F, S0, S1, 22.0, 22.5, 10.3, 13.0);
    fbox('lime', F, S0, S1, 21.95, 22.55, 13.0, 13.2);
    fbox('conc', F, S0, S1, 22.5, 27.0, 10.3, 13.0);
    fbox('glass', F, S0, S1, 27.0, 27.1, 13.0, 16.4);
    for (let s = S0 + 6; s < S1; s += 9) fbox('conc', F, s - 0.3, s + 0.3, 26.2, 26.8, 13.0, 16.4);
    fbox('conc', F, S0, S1, 21.8, 27.5, 16.4, 17.6);
    fbox('glass', F, S0, S1, 21.74, 21.8, 16.6, 17.4);              // ribbon board
    fbox('conc', F, S0, S1, 21.8, 22.15, 17.6, 18.6);               // parapet
    const N = 14, dd = 13.2 / N, rise = 6.6 / (N - 1);
    for (let r = 0; r < N; r++) {
      const o = 21.8 + r * dd; fbox('conc', F, S0, S1, o, o + dd + 0.01, o < 27.5 ? 16.4 : 13.0, 17.6 + r * rise);
    }
    // suites core, field face, exterior face
    fbox('conc', F, S0, S1, 35.25, 56.25, 20.3, 37.0);
    fbox('glass', F, S0, S1, 35.0, 35.3, 24.2, 36.4);
    for (const [y0, y1] of [[24.2, 25.0], [28.4, 29.2], [32.6, 33.4], [36.2, 37.6]]) fbox('conc', F, S0, S1, 34.6, 35.3, y0, y1);
    for (let s = S0 + 3; s < S1; s += 6) fbox('conc', F, s - 0.12, s + 0.12, 34.85, 35.3, 24.2, 36.4);
    fbox('glass', F, S0 + 14, S1 - 14, 56.2, 56.5, 20.3, 36.4);   // between the brick stair towers (its ends lay in their faces)
    for (const [y0, y1] of [[24.2, 24.8], [28.4, 29.0], [32.6, 33.2]]) fbox('conc', F, S0 + 13.98, S1 - 13.98, 56.2, 56.75, y0, y1);   // ends 2 cm into the towers, off the glass's end faces
    fbox('conc', F, S0, S1, 56.0, 56.8, 36.2, 37.6);
    for (let s = S0 + 7; s <= S1 - 7; s += 3.3) fbox('conc', F, s - 0.1, s + 0.1, 56.2, 56.65, 20.3, 36.4);
    // north end: white block with slot windows, brick stair towers at both ends
    fbox('conc', F, S0 - 0.2, S0 + 7, 38.0, 57.0, 20.3, 38.6);
    for (let s = S0 + 1.0; s < S0 + 7; s += 1.25) fbox('glass', F, s - 0.42, s + 0.42, 57.0, 57.05, 21.5, 37.6);
    fbox('brick', F, S0 + 7, S0 + 14, 46.0, 57.2, 20.3, 40.6);
    fbox('lime', F, S0 + 6.8, S0 + 14.2, 45.8, 57.4, 40.6, 40.9);
    fbox('brick', F, S1 - 14, S1 - 7, 46.0, 57.2, 20.3, 40.6);
    fbox('lime', F, S1 - 14.2, S1 - 6.8, 45.8, 57.4, 40.6, 40.9);
    for (const sc of [S0 + 10.5, S1 - 10.5]) for (let y = 22; y < 39; y += 4.2) fbox('glass', F, sc - 0.8, sc + 0.8, 57.2, 57.25, y, y + 2.4);
    // press box on the roof and the central top block
    const sm = (S0 + S1) / 2;
    fbox('conc', F, sm - 32, sm + 32, 39.5, 52.0, 37.0, 41.0);
    fbox('glass', F, sm - 32, sm + 32, 39.3, 39.55, 37.9, 40.3);
    fbox('conc', F, sm - 10, sm + 10, 41.0, 50.0, 41.0, 43.6);
    fbox('glass', F, sm - 6, sm + 6, 40.9, 41.05, 41.6, 43.0);
    // "ILLINI" frame on the exterior, sitting on the attic
    const sc = 74, hw = 12.9;
    fbox('glass', F, sc - hw, sc + hw, 56.5, 59.0, 20.3, 30.4);
    fbox('conc', F, sc - hw - 0.4, sc + hw + 0.4, 56.5, 60.0, 29.4, 31.0);
    fbox('conc', F, sc - hw - 0.4, sc + hw + 0.4, 56.5, 59.8, 20.28, 21.1);   // 2 cm under the glass's underside (seen from the ground)
    fbox('conc', F, sc - hw - 0.4, sc + hw + 0.4, 56.5, 59.6, 27.9, 28.3);
    for (let i = 0; i <= 6; i++) fbox('conc', F, sc - hw + i * 4.3 - 0.35, sc - hw + i * 4.3 + 0.35, 56.5, 59.9, 20.3, 29.4);
    // letters (the exterior faces west; reading left-to-right from outside runs from low s to high s)
    const yl0 = 24.2, yl1 = 27.0, lo0 = 59.25, lo1 = 59.5;
    const L = (s0, s1, y0, y1) => fbox('field', F, s0, s1, lo0, lo1, y0, y1);
    'ILLINI'.split('').forEach((ch, i) => {
      const c = sc - hw + 2.15 + i * 4.3; // bay centre, first letter at the low-s end
      if (ch === 'I') L(c - 0.25, c + 0.25, yl0, yl1);
      else if (ch === 'L') { L(c - 0.95, c - 0.45, yl0, yl1); L(c - 0.95, c + 0.95, yl0, yl0 + 0.45); }
      else {
        L(c + 0.55, c + 1.0, yl0, yl1); L(c - 1.0, c - 0.55, yl0, yl1);
        const [x, z] = at(F, c, (lo0 + lo1) / 2), g = new T.BoxGeometry(0.45, 3.2, lo1 - lo0);
        g.rotateZ(0.62); g.rotateY(ang(F)); g.translate(x, (yl0 + yl1) / 2, z); G.field.push(g);
      }
    });
    // light towers
    for (const s of [S0 + 4, S1 - 4]) {
      const [x, z] = at(F, s, 45);
      G.conc.push(kit.cyl(0.45, 0.65, 8.5, x, 37.0, z, 8));
      fbox('glass', F, s - 4, s + 4, 44.6, 45.4, 44.5, 48.5);
      fbox('conc', F, s - 4.2, s + 4.2, 45.4, 45.7, 44.3, 48.7);
    }
  }

  // ---------------------------------------------------------------- east: concourse and upper deck
  {
    const S0 = 2.4, S1 = 131.8, F = E;
    fbox('glass', F, S0, S1, 24.5, 24.6, 10.3, 13.6);
    for (let s = S0 + 4; s < S1; s += 9) fbox('conc', F, s - 0.4, s + 0.4, 22.3, 23.1, 10.3, 13.6);
    fbox('conc', F, S0, S1, 22.0, 22.6, 13.6, 15.6);
    const N = 26, dd = 24.4 / N, rise = 0.36, yR = (o) => 14.6 + Math.min(N - 1, Math.floor((o - 22.6) / dd)) * rise;
    for (let r = 0; r < N; r++) {
      const o = 22.6 + r * dd; fbox('conc', F, S0, S1, o, o + dd + 0.01, o < 24.6 ? 13.6 : 10.3, 14.6 + r * rise);
    }
    fbox('conc', F, S0, S1, 47.0, 47.6, 19.9, 24.8);
    fbox('lime', F, S0 - 0.1, S1 + 0.1, 46.9, 47.75, 24.8, 25.0);
    for (let s = S0 + 10; s < S1 - 6; s += 13) {
      const y = yR(35) - 0.05;
      fbox('glass', F, s - 1.2, s + 1.2, 35, 41.0, y, y + 2.3);
      fbox('conc', F, s - 1.5, s - 1.2, 35, 41.0, y, y + 2.45);
      fbox('conc', F, s + 1.2, s + 1.5, 35, 41.0, y, y + 2.45);
    }
    // seat-band stripes: aisles every 13 m as slightly raised strips
    for (let s = S0 + 3.5; s < S1; s += 13) {
      for (let r = 2; r < N; r += 1) { const o = 22.6 + r * dd; fbox('conc', F, s - 0.6, s + 0.6, o, o + dd, 14.6 + r * rise, 14.6 + r * rise + 0.12); }
    }
    for (const s of [S0 + 14, S1 - 14]) {
      const [x, z] = at(F, s, 46.6);
      G.conc.push(kit.cyl(0.45, 0.65, 14, x, 25.0, z, 8));
      fbox('glass', F, s - 4, s + 4, 46.0, 46.8, 37.4, 41.4);
      fbox('conc', F, s - 4.2, s + 4.2, 46.8, 47.1, 37.2, 41.6);
    }
  }

  // ---------------------------------------------------------------- 2008 north structure (white frame, glazed concourse)
  {
    const parts = [frame(-811.3, 796.7, -785.9, 796.3, FC[0], FC[1]), frame(-785.9, 792.4, -684.0, 791.1, FC[0], FC[1])];
    for (const F of parts) {
      const L = F.L, a = at(F, L / 2, 0), D = Math.max(3.5, a[1] < 794 ? 800.9 - a[1] : 800.9 - a[1]);
      fbox('conc', F, 0, L, -D, -0.6, 10.3, 16.0);
      fbox('conc', F, -0.3, L + 0.3, -D - 0.6, 0.9, 16.0, 16.7);
      fbox('glass', F, 0, L, -0.62, -0.55, 10.45, 16.0);
      fbox('glass', F, 0, L, -D - 0.06, -D + 0.02, 11.0, 15.6);
      fbox('conc', F, 0, L, -0.1, 0.5, 9.8, 10.6);
      const n = Math.max(2, Math.round(L / 8)), st = L / n;
      for (let i = 0; i <= n; i++) fbox('conc', F, i * st - 0.6, i * st + 0.6, -0.2, 0.75, 0, 16.0);
      for (let i = 0; i < n; i++) fbox('glass', F, i * st + 1.4, (i + 1) * st - 1.4, -0.02, 0.05, 0.3, 3.6);
      // portal frames standing on the roof edge
      for (let i = 0; i <= n; i += 2) fbox('conc', F, i * st - 0.35, i * st + 0.35, -0.2, 0.5, 16.7, 19.5);
      fbox('conc', F, -0.3, L + 0.3, -0.2, 0.5, 19.0, 19.6);
    }
  }
  yield;

  // ---------------------------------------------------------------- outer shell (south horseshoe + links), from the footprint
  {
    const o = fp.outer, n = o.length;
    let A = 0; for (let i = 0; i < n; i++) { const a = o[i], b = o[(i + 1) % n]; A += a[0] * b[1] - b[0] * a[1]; }
    const sg = A > 0 ? 1 : -1;
    const o12 = kit.offset(o, 0.12), o30 = kit.offset(o, 0.3), o15 = kit.offset(o, 0.15), i40 = kit.offset(o, -0.4);
    const inTower = (x, z) => towers.some(t => x > t.b[0] - 1 && x < t.b[1] + 1 && z > t.b[2] - 1 && z < t.b[3] + 1);
    let item = 0;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, a = o[i], b = o[j];
      if ((a[0] < -840 && b[0] < -840) || (a[0] > -652 && b[0] > -652)) continue;
      const mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2;
      if (inTower(mx, mz)) continue;
      const north = mz < 800;
      const nrm = [(b[1] - a[1]) * sg, 0, -(b[0] - a[0]) * sg];
      const wall = (p, q, y0, y1, m, h = nrm) => quad(m, [p[0], y0, p[1]], [q[0], y0, q[1]], [q[0], y1, q[1]], [p[0], y1, p[1]], h);
      const flat = (p, q, r, s, y, m, h) => quad(m, [p[0], y, p[1]], [q[0], y, q[1]], [r[0], y, r[1]], [s[0], y, s[1]], h);
      const top = north ? 10.4 : 11.6;
      wall(a, b, 0, top, 'brick');
      wall(o12[i], o12[j], 0, 1.0, 'lime'); flat(a, b, o12[j], o12[i], 1.0, 'lime', [0, 1, 0]);
      if (!north) {
        wall(o30[i], o30[j], 9.6, 10.45, 'lime'); flat(a, b, o30[j], o30[i], 10.45, 'lime', [0, 1, 0]); flat(a, b, o30[j], o30[i], 9.6, 'lime', [0, -1, 0]);
        wall(o15[i], o15[j], 11.6, 11.9, 'lime'); flat(i40[i], i40[j], o15[j], o15[i], 11.9, 'lime', [0, 1, 0]);
        wall(i40[i], i40[j], 10.3, 11.9, 'brick', [-nrm[0], 0, -nrm[2]]);
        // gates and windows on the horseshoe
        const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
        if (L > 5) {
          const F = { ax: a[0], az: a[1], u: [(b[0] - a[0]) / L, (b[1] - a[1]) / L], n: [nrm[0] / L, nrm[2] / L], L };
          const k = Math.max(1, Math.round(L / 6.5)), st = L / k;
          for (let q = 0; q < k; q++) { const s = (q + 0.5) * st; if (item++ % 3 === 1 && st > 4.4) gate(F, s); else windowAt(F, s); }
        }
      }
    }
  }

  // ---------------------------------------------------------------- field
  {
    // The turf leaves out what is painted (end zones, border, midfield I): laid 3 cm over it, they sank into it from afar
    const TF = { ax: -745.2, az: 889.5, u: W.u, n: [W.u[1], -W.u[0]] }, turf = (r) => r.map(([s, o]) => at(TF, s, o));
    const PX = 54.86 + 1.83, PY = 24.38 + 1.83, GL = 45.72, SY = 24.38;
    G.field.push(kit.extrude(inner, 0.0, 0.2, [turf([[-PX, -PY], [PX, -PY], [PX, PY], [-PX, PY]])]));
    G.field.push(kit.extrude(turf([[-GL, -SY], [GL, -SY], [GL, SY], [-GL, SY]]), 0.0, 0.2,
      [turf([[-3.4, -4.3], [3.4, -4.3], [3.4, -3], [1.2, -3], [1.2, 3], [3.4, 3], [3.4, 4.3], [-3.4, 4.3], [-3.4, 3], [-1.2, 3], [-1.2, -3], [-3.4, -3]])]));
    // the turf is 20 cm deep: tell the ground under it, so shoes and bike wheels rest on the grass instead of in it
    // (rows of strips across the opening, each spanning it wall to wall)
    for (let z = 823.4; z < 973.4; z += 1.6) {
      const xs = [];
      for (let i = 0; i < inner.length; i++) {
        const [ax, az] = inner[i], [bx, bz] = inner[(i + 1) % inner.length];
        if ((az <= z) !== (bz <= z)) xs.push(ax + (z - az) / (bz - az) * (bx - ax));
      }
      if (xs.length < 2) continue;
      const x0 = Math.min(...xs) + 0.8, x1 = Math.max(...xs) - 0.8;
      if (x1 > x0) raisedStrip(x0, z, x1, z, 0.85, 0.2);
    }
    const u = W.u, F = { ax: -745.2, az: 889.5, u, n: [u[1], -u[0]] };
    const HL = 54.86, HW = 24.38, EZ = 45.72, LY = 0.2, LT = 0.245, LZ = 0.23;
    // the end zones, the midfield I and the white border stand a few cm proud of the turf: register them too (rows of
    // strips along the field, each inside the box), so feet and wheels ride on top rather than 3-5 cm into them
    const fstrips = (s0, s1, o0, o1, h) => {
      const n = Math.max(1, Math.ceil((o1 - o0) / 1.6)), sp = (o1 - o0) / n, hw = sp / 2 + 0.05;
      const a = Math.min(s0 + hw, (s0 + s1) / 2), b = Math.max(s1 - hw, (s0 + s1) / 2);
      for (let i = 0; i < n; i++) { const o = o0 + (i + 0.5) * sp, [ax, az] = at(F, a, o), [bx, bz] = at(F, b, o); raisedStrip(ax, az, bx, bz, hw, h); }
    };
    const raised = (m, s0, s1, o0, o1, y1) => { fbox(m, F, s0, s1, o0, o1, 0, y1); fstrips(s0, s1, o0, o1, y1); };
    raised('field', EZ, HL, -HW, HW, LZ);
    raised('field', -HL, -EZ, -HW, HW, LZ);
    // midfield block "I"
    raised('field', -1.2, 1.2, -3.0, 3.0, LZ);
    raised('field', -3.4, 3.4, -4.3, -3.0, LZ);
    raised('field', -3.4, 3.4, 3.0, 4.3, LZ);
    // white border and lines
    raised('conc', -HL - 1.83, HL + 1.83, HW, HW + 1.83, LT);
    raised('conc', -HL - 1.83, HL + 1.83, -HW - 1.83, -HW, LT);
    raised('conc', HL, HL + 1.83, -HW, HW, LT);
    raised('conc', -HL - 1.83, -HL, -HW, HW, LT);
    for (let k = 0; k <= 20; k++) {
      const s = -EZ + k * 4.572, hw = (k === 0 || k === 20) ? 0.15 : 0.1;
      if (k === 10) continue;
      fbox('conc', F, s - hw, s + hw, -HW, HW, LY, LT);
    }
    fbox('conc', F, -0.1, 0.1, -HW, -4.6, LY, LT); fbox('conc', F, -0.1, 0.1, 4.6, HW, LY, LT);
    for (let k = 1; k < 20; k++) for (const o of [-3.1, 3.1]) { const s = -EZ + k * 4.572; fbox('conc', F, s - 0.05, s + 0.05, o - 0.3, o + 0.3, LY, LT); }
    // goalposts
    for (const sg of [-1, 1]) {
      const sp = sg * (HL + 1.6), [px, pz] = at(F, sp, 0);
      G.conc.push(kit.cyl(0.16, 0.2, 3.05, px, 0, pz, 8));
      fbox('conc', F, sp - 0.1, sp + 0.1, -2.82, 2.82, 2.95, 3.15);
      for (const o of [-2.82, 2.82]) { const [x, z] = at(F, sp, o); G.conc.push(kit.cyl(0.06, 0.08, 9.0, x, 3.05, z, 6, true)); }
    }
  }

  // ---------------------------------------------------------------- south video board (w1095269530)
  {
    const sb = kit.footprint('w1095269530');
    let cx = -743.35, cz = 1003.0, w = 37.9;
    if (sb) { const xs = sb.outer.map(p => p[0]); cx = sb.cx; cz = sb.cz; w = Math.max(...xs) - Math.min(...xs); }
    const yb = 14.6;
    G.glass.push(kit.box(w, 13, 2.2, cx, yb, cz));
    G.conc.push(kit.box(w + 0.6, 0.5, 2.6, cx, yb + 13, cz));
    G.conc.push(kit.box(w + 1.2, 1.2, 3.0, cx, yb - 1.2, cz));
    for (const dx of [-0.42, -0.14, 0.14, 0.42]) G.conc.push(kit.box(1.4, yb - 1.2, 1.4, cx + dx * w, 0, cz));
    G.conc.push(kit.box(w * 0.92, 0.3, 0.3, cx, yb, cz - 1.25));              // catwalk rail
    // orange block "I" on top
    G.field.push(kit.box(1.3, 2.4, 0.6, cx, yb + 14.2, cz));
    G.field.push(kit.box(3.4, 0.7, 0.6, cx, yb + 13.5, cz));
    G.field.push(kit.box(3.4, 0.7, 0.6, cx, yb + 16.6, cz));
  }
  yield;

  // ---------------------------------------------------------------- assemble
  for (const k of Object.keys(G)) {
    if (R[k].length) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(R[k], 3)); g.computeVertexNormals(); G[k].push(g); }
    if (!G[k].length) continue;
    const mesh = yield* kit.mergeSteps(G[k], M[k], { shadow: k !== 'field' });
    mesh.name = 'stadium-' + k;
    group.add(mesh);
    yield;
  }
  return { object: group };
}
