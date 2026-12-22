// The research block between Goodwin Avenue and Harvey Street, north of Loomis Lab and south of Springfield Avenue
// (Urbana), modelled as five neighbouring buildings that share one brick-and-concrete language:
//  - Frederick Seitz Materials Research Laboratory (104 S Goodwin; OSM: 4 storeys). From photos taken on the Goodwin
//    lawn: red brick with continuous ribbon windows over pale concrete sill bands and a solid brick parapet storey; on
//    the Goodwin front a ground-floor loggia of square concrete piers (some in pairs) under a deep concrete fascia,
//    with a raised entrance terrace, a long ramp with steel railings and dark yew hedges, and a full-height dark glazed
//    stair hall beside it. A grey screened mechanical enclosure (seen over Loomis from Green Street) and lab exhaust
//    stacks on the roof. Crabapples, a chain-and-post edge along the Goodwin walk and the brown University sign.
//  - Superconductivity Center (100 S Goodwin): the three-storey link between the MRL and the ESB, in the same ribbon
//    language with brick piers; doors where the cross-campus walk passes its north arm. No photo: inferred.
//  - Engineering Sciences Building (1101 W Springfield). From a photo taken from Goodwin Avenue (south-west): a tall
//    red-brick block of flat brick piers and narrow full-height window slots (six aluminium-framed units each, dark
//    caps), a pair of brick-red louvres high in the corner bay, and a big grey perforated-metal mechanical screen
//    with a white panel end on the roof. The lower wings on Springfield continue the pier-and-slot system (inferred),
//    with entrances under concrete canopies, a loading dock, fans and air handlers.
//  - Advanced Computation Building (1011 W Springfield): a 1971 west half (built as the Astronomy Building) and an
//    NCSA data-centre east half of about 2000, joined by a recessed glass entry; a glazed entrance pavilion on
//    Springfield, chillers on the roof and a standby generator beside it. No photo: massing from OSM, details
//    inferred from its history and use.
//  - Public Safety Building (1110 W Springfield, University of Illinois Police). No photo: a three-storey brick block
//    with punched windows, an entrance canopy and flagpoles on Springfield, garage doors for the patrol cars behind,
//    and a lattice radio mast on the roof (one shows over the ESB in the photo).
// Each building is built axis-aligned in its own local frame (x east, z south) and turned to its OSM outline.
import { drawDoor } from './door-kit.js';
export const meta = { name: 'MRL, Engineering Sciences and Advanced Computation', osm: ['w142439016', 'w142439023', 'w142439013', 'w142439009', 'w243732569'] };

export function build(kit) {
  const { THREE } = kit;
  const V3 = THREE.Vector3, V2 = THREE.Vector2;

  // ---------------------------------------------------------------- colours
  const R = { mrl: '#6f4a3d', sc: '#6d4a3e', esb: '#6c4639', acbW: '#634033', acbE: '#735244', psb: '#6a5042' };
  const C = { conc: '#c2bdb2', soffit: '#cdc8bd', cope: '#bcb6aa', roof: '#5d5b57', roof2: '#696761', pave: '#b3ada2', step: '#c4beb2', curb: '#a9a398', mulch: '#4a3a2c' };
  const K = {
    bronze: '#2f2b28', alum: '#a2a7a8', cap: '#3a3c3d', screen: '#8a8e90', rib: '#9a9ea0', band: '#aeb2b3', white: '#d8dad9',
    galv: '#b4b6b2', louv: '#6e4336', black: '#1c1c1c', blue: '#22407a', orange: '#d8612a', beige: '#c6c0ae', chiller: '#c8cbc6',
    fan: '#2b2d2e', mast: '#9a9d9e', door: '#8f9395', rail: '#8c9092', board: '#2b2421', duct: '#a9acaa',
  };

  // ---------------------------------------------------------------- buckets (per building, flushed into OUT)
  const OUT = { Bk: [], Cn: [], Gl: [], Mt: [] };
  const mk = (vc, col) => ({ g: [], t: {}, vc, col });
  let Bk, Cn, Gl, Mt, B;
  const add = (M, g) => { if (M.vc) kit.tint(g, M.col); M.g.push(g); return g; };
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const crs = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  function tri(M, a, b, c, hint) {
    const k = M.vc ? M.col : '-', T = M.t[k] || (M.t[k] = []);
    if (hint && dot(crs(sub(b, a), sub(c, a)), hint) < 0) T.push(...a, ...c, ...b); else T.push(...a, ...b, ...c);
  }
  function quad(M, a, b, c, d, hint) { tri(M, a, b, c, hint); tri(M, a, c, d, hint); }
  const bx = (M, x0, x1, y0, y1, z0, z1) => add(M, kit.box(x1 - x0, y1 - y0, z1 - z0, (x0 + x1) / 2, y0, (z0 + z1) / 2));
  const cyl = (M, r0, r1, h, x, y, z, seg = 10, open = false) => add(M, kit.cyl(r0, r1, h, x, y, z, seg, open));
  function beam(M, p, q, a, b, up = [0, 1, 0]) {
    const P = new V3(...p), Q = new V3(...q), L = P.distanceTo(Q);
    if (L < 1e-4) return;
    const g = new THREE.BoxGeometry(a, b, L);
    g.applyMatrix4(new THREE.Matrix4().lookAt(P, Q, new V3(...up)));
    g.translate((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2); add(M, g);
  }
  function flatPoly(M, ring, y) {
    const g = new THREE.ShapeGeometry(new THREE.Shape(ring.map(([x, z]) => new V2(x, -z))));
    g.rotateX(-Math.PI / 2); g.translate(0, y, 0); return add(M, g);
  }
  function fin(M) {
    for (const [col, T] of Object.entries(M.t)) {
      if (!T.length) continue;
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(T, 3)); g.computeVertexNormals();
      if (M.vc) kit.tint(g, col);
      M.g.push(g);
    }
    for (const g of M.g) if (!g.attributes.normal) g.computeVertexNormals();
    return M.g;
  }
  // start a building: local frame at (OX, OZ) turned by PHI (three.js rotation.y)
  function begin(OX, OZ, PHI) {
    B = { OX, OZ, PHI, c: Math.cos(PHI), s: Math.sin(PHI) };
    Bk = mk(true, '#ffffff'); Cn = mk(true, C.conc); Gl = mk(false, '-'); Mt = mk(true, K.bronze);
  }
  function finish() {
    const m = new THREE.Matrix4().makeRotationY(B.PHI).setPosition(B.OX, 0, B.OZ);
    for (const [k, M] of [['Bk', Bk], ['Cn', Cn], ['Gl', Gl], ['Mt', Mt]]) for (const g of fin(M)) { g.applyMatrix4(m); OUT[k].push(g); }
  }
  const W = (x, z) => [B.OX + x * B.c + z * B.s, B.OZ - x * B.s + z * B.c];
  const colBox = (x0, x1, z0, z1, h) => { const [cx, cz] = W((x0 + x1) / 2, (z0 + z1) / 2); kit.collideBox(cx, cz, x1 - x0, z1 - z0, -B.PHI, h); };

  // ---------------------------------------------------------------- facade planes
  // origin (px,pz) is the left end seen from outside, (nx,nz) the outward normal, u runs along the face.
  // Depth 'dep' is measured inward from the face; negative = in front of it.
  function frame(px, pz, nx, nz) {
    const dx = nz, dz = -nx;
    const m = new THREE.Matrix4().makeBasis(new V3(dx, 0, dz), new V3(0, 1, 0), new V3(nx, 0, nz)).setPosition(px, 0, pz);
    return { m, n: [nx, 0, nz], d: [dx, 0, dz], P: (u, y, dep = 0) => [px + dx * u - nx * dep, y, pz + dz * u - nz * dep] };
  }
  function fbx(M, fr, u0, u1, y0, y1, d0, d1) {
    const g = new THREE.BoxGeometry(u1 - u0, y1 - y0, d1 - d0);
    g.translate((u0 + u1) / 2, (y0 + y1) / 2, -(d0 + d1) / 2); g.applyMatrix4(fr.m); return add(M, g);
  }
  const fquad = (M, fr, u0, u1, y0, y1, dep) => quad(M, fr.P(u0, y0, dep), fr.P(u1, y0, dep), fr.P(u1, y1, dep), fr.P(u0, y1, dep), fr.n);
  // wall plane at depth dep with real openings; each opening gets reveals (brick unless h.rev) and glass at dep + h.D
  function wallAt(fr, u0, u1, y0, y1, dep, holes, col) {
    const sh = new THREE.Shape([new V2(u0, y0), new V2(u1, y0), new V2(u1, y1), new V2(u0, y1)]);
    for (const h of holes) sh.holes.push(new THREE.Path([new V2(h.u0, h.y0), new V2(h.u1, h.y0), new V2(h.u1, h.y1), new V2(h.u0, h.y1)]));
    const g = new THREE.ShapeGeometry(sh); g.translate(0, 0, -dep); g.applyMatrix4(fr.m); Bk.col = col; add(Bk, g);
    for (const h of holes) {
      const RM = h.rev ? h.rev.M : Bk; RM.col = h.rev ? h.rev.col : col;
      const p = [[h.u0, h.y0], [h.u1, h.y0], [h.u1, h.y1], [h.u0, h.y1]], cu = (h.u0 + h.u1) / 2, cy = (h.y0 + h.y1) / 2;
      for (let i = 0; i < 4; i++) {
        const a = p[i], b = p[(i + 1) % 4], mu = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
        quad(RM, fr.P(a[0], a[1], dep), fr.P(b[0], b[1], dep), fr.P(b[0], b[1], dep + h.D), fr.P(a[0], a[1], dep + h.D),
          [fr.d[0] * (cu - mu), cy - my, fr.d[2] * (cu - mu)]);
      }
      if (!h.noGlass) fquad(Gl, fr, h.u0, h.u1, h.y0, h.y1, dep + h.D);
    }
  }
  // window frame just in front of the glass, with mullions every ~mull metres and transoms at heights tr
  function frames(fr, h, dep, { col = K.bronze, mull = 0, tr = [], t = 0.06 } = {}) {
    const d = dep + h.D - 0.03; Mt.col = col;
    const q = (a, b, c, e) => fquad(Mt, fr, a, b, c, e, d);
    q(h.u0, h.u0 + t, h.y0, h.y1); q(h.u1 - t, h.u1, h.y0, h.y1); q(h.u0 + t, h.u1 - t, h.y0, h.y0 + t); q(h.u0 + t, h.u1 - t, h.y1 - t, h.y1);
    if (mull) { const n = Math.max(1, Math.round((h.u1 - h.u0) / mull)); for (let i = 1; i < n; i++) { const u = h.u0 + (h.u1 - h.u0) * i / n; q(u - 0.035, u + 0.035, h.y0 + t, h.y1 - t); } }
    for (const y of tr) if (y > h.y0 + 0.1 && y < h.y1 - 0.1) q(h.u0 + t, h.u1 - t, y - 0.035, y + 0.035);
  }
  // horizontal louvre blades in an opening (no glass behind: a dark plate)
  function louvre(fr, h, bladeCol, backCol) {
    Mt.col = backCol; fquad(Mt, fr, h.u0, h.u1, h.y0, h.y1, h.D);
    Mt.col = bladeCol;
    for (let y = h.y0 + 0.1; y < h.y1 - 0.05; y += 0.16) {
      quad(Mt, fr.P(h.u0, y - 0.07, h.D - 0.02), fr.P(h.u1, y - 0.07, h.D - 0.02), fr.P(h.u1, y + 0.05, 0.03), fr.P(h.u0, y + 0.05, 0.03), [fr.n[0], 1, fr.n[2]]);
    }
  }
  // a doorway (glass doors and transom under a concrete head) with a flat canopy and a landing
  function door(fr, holes, u, w, h, o = {}) {
    const d = { u0: u - w / 2, u1: u + w / 2, y0: 0.02, y1: h, D: o.D ?? 0.35, kind: 'door', noGlass: true, rev: { M: Cn, col: C.conc } };
    holes.push(d); d.post = () => {
      doorSet(fr, u, d.D, { w, h: h - 0.1, y0: 0.1 }, o.fcol);
      if (o.canopy !== false) {
        const cw = o.cw ?? w + 2.4, cd = o.cd ?? 2.4, cy = h + 0.25;
        Cn.col = C.conc; fbx(Cn, fr, u - cw / 2, u + cw / 2, cy, cy + 0.32, -cd, 0);
        Mt.col = K.cap; fbx(Mt, fr, u - cw / 2 - 0.02, u + cw / 2 + 0.02, cy + 0.32, cy + 0.4, -cd - 0.02, 0);
      }
      Cn.col = C.step; fbx(Cn, fr, u - w / 2 - 1.0, u + w / 2 + 1.0, -0.25, 0.1, -2.2, d.D);
    };
    return d;
  }
  // glass doors (door-kit.js) with their pane at depth dep
  function doorSet(fr, u, dep, o, col = K.bronze) {
    drawDoor({ pull: 'bar', ...o }, u, dep, (role, u0, u1, y0, y1, d0, d1) => {
      if (role === 'glass') return fquad(Gl, fr, u0, u1, y0, y1, d0);
      Mt.col = role === 'pull' ? '#c6cacc' : col; fbx(Mt, fr, u0, u1, y0, y1, d0, d1);
    });
  }

  // ---------------------------------------------------------------- polygon parts with their own heights
  function inPoly([x, z], poly) {
    let c = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const [xi, zi] = poly[i], [xj, zj] = poly[j];
      if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c;
    }
    return c;
  }
  function sidesOf(poly) {
    const out = [];
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i], b = poly[(i + 1) % poly.length], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz);
      if (L < 0.05) continue;
      let nx = -dz / L, nz = dx / L; const mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2;
      if (inPoly([mx + nx * 0.05, mz + nz * 0.05], poly)) { nx = -nx; nz = -nz; }
      const o = dx * nz - dz * nx > 0 ? a : b;
      out.push({ o, n: [nx, nz], L, mid: [mx, mz] });
    }
    return out;
  }
  const sideOf = (n) => Math.abs(n[0]) > Math.abs(n[1]) ? (n[0] < 0 ? 'W' : 'E') : (n[1] < 0 ? 'N' : 'S');
  // walls on every side, exposed only where no taller neighbouring part covers them; then parapets, coping and roof
  function buildParts(parts) {
    for (const P of parts) P.sides = sidesOf(P.poly);
    for (const P of parts) {
      for (const S of P.sides) {
        const ux = S.n[1], uz = -S.n[0], iv = [];
        for (const Q of parts) if (Q !== P) for (const T of Q.sides) {
          if (T.n[0] * S.n[0] + T.n[1] * S.n[1] > -0.99) continue;
          if (Math.abs((T.o[0] - S.o[0]) * S.n[0] + (T.o[1] - S.o[1]) * S.n[1]) > 0.35) continue;
          const t1 = (T.o[0] - S.o[0]) * ux + (T.o[1] - S.o[1]) * uz, a = Math.max(0, t1 - T.L), b = Math.min(S.L, t1);
          if (b - a > 0.15) iv.push([a, b, Q.H]);
        }
        const bp = [0, S.L]; for (const [a, b] of iv) bp.push(a, b); bp.sort((x, y) => x - y);
        const pts = [bp[0]]; for (const t of bp) if (t - pts[pts.length - 1] > 0.05) pts.push(t); pts[pts.length - 1] = S.L;
        const fr = frame(S.o[0], S.o[1], S.n[0], S.n[1]);
        for (let k = 0; k + 1 < pts.length; k++) {
          const ta = pts[k], tb = pts[k + 1], tm = (ta + tb) / 2;
          let y0 = -0.3; for (const [a, b, h] of iv) if (tm > a && tm < b) y0 = Math.max(y0, h);
          if (y0 >= P.H - 0.05) continue;
          P.style(fr, { ta, tb, y0, y1: P.H, S, P, L: S.L, side: sideOf(S.n), first: ta < 0.01, last: tb > S.L - 0.01 });
        }
      }
      // inner parapet faces, coping, roof membrane, concrete bands
      const RY = P.roof ?? P.H - 0.75, inner = kit.offset(P.poly, -0.3);
      Bk.col = P.col;
      for (let i = 0; i < inner.length; i++) {
        const a = inner[i], b = inner[(i + 1) % inner.length], mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2;
        const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz) || 1; let nx = -dz / L, nz = dx / L;
        if (!inPoly([mx + nx * 0.05, mz + nz * 0.05], inner)) { nx = -nx; nz = -nz; }
        quad(Bk, [a[0], RY, a[1]], [b[0], RY, b[1]], [b[0], P.H, b[1]], [a[0], P.H, a[1]], [nx, 0, nz]);
      }
      Cn.col = P.cope || C.cope; add(Cn, kit.extrude(kit.offset(P.poly, 0.05), P.H, P.H + 0.1, [kit.offset(P.poly, -0.36)]));
      Cn.col = P.roofCol || C.roof; flatPoly(Cn, inner, RY);
      for (const [y0, y1, off, col] of P.bands || []) { Cn.col = col || C.conc; add(Cn, kit.extrude(kit.offset(P.poly, off), y0, y1)); }
    }
  }
  // subtract [c0,c1] from a list of intervals
  const cut = (ivs, c0, c1) => ivs.flatMap(([a, b]) => (c1 <= a || c0 >= b) ? [[a, b]] : [[a, Math.min(b, c0)], [Math.max(a, c1), b]].filter(([p, q]) => q - p > 0.05));

  // ---------------------------------------------------------------- facade systems
  // Ribbon windows: one continuous band of glass per floor over a concrete sill band (MRL, Superconductivity Center).
  // o.excl(sg) -> [[u0,u1,ylo,yhi]] zones the ribbons skip; o.pier splits ribbons into windows with brick piers.
  const ribbon = (o) => function (fr, sg) {
    const { ta, tb, y0, y1, L } = sg, holes = [];
    const ex = (o.excl && o.excl(sg)) || [];
    for (const f of o.floors) {
      const wy0 = f + o.wy[0], wy1 = f + o.wy[1];
      if (wy0 < y0 + 0.25 || wy1 > y1 - 0.4) continue;
      let ivs = [[ta + (sg.first ? o.e : 0.45), tb - (sg.last ? o.e : 0.45)]];
      for (const z of ex) if (z[2] === undefined || !(wy1 < z[2] || wy0 > z[3])) ivs = cut(ivs, z[0] - 0.45, z[1] + 0.45);
      if (o.pier) {
        const out = [];
        for (const [a, b] of ivs) { const n = Math.max(1, Math.round((b - a + o.pw) / o.pier)), w = (b - a - (n - 1) * o.pw) / n; for (let i = 0; i < n; i++) out.push([a + i * (w + o.pw), a + i * (w + o.pw) + w]); }
        ivs = out;
      }
      for (const [u0, u1] of ivs) if (u1 - u0 > 1.2) holes.push({ u0, u1, y0: wy0, y1: wy1, D: 0.2, kind: 'rib' });
    }
    if (o.extra) o.extra(fr, sg, holes);
    wallAt(fr, ta, tb, y0, y1, 0, holes, sg.P.col);
    for (const h of holes) { if (h.kind === 'rib') frames(fr, h, 0, { col: o.fcol || K.bronze, mull: o.mull || 1.5 }); if (h.post) h.post(); }
    if (o.post) o.post(fr, sg, holes);
  };
  // Piers and slots: flat brick piers with narrow full-height window slots, each a stack of aluminium-framed units
  // with spandrel panels, a narrow and a wide pane and a dark cap (ESB; the 1971 half of the ACB).
  const slots = (o) => function (fr, sg) {
    const { ta, tb, y0, y1, L } = sg, holes = [];
    let us = o.at ? o.at(sg) : null;
    if (!us) { us = []; if (L >= 5) { const n = Math.floor((L - 2.4) / o.sp) + 1; for (let k = 0; k < n; k++) us.push(L / 2 + (k - (n - 1) / 2) * o.sp); } }
    const ex = (o.excl && o.excl(sg)) || [];
    const top = y1 - o.top;
    for (const u of us) {
      const a = u - o.w / 2, b = u + o.w / 2; if (a < ta + 0.45 || b > tb - 0.45) continue;
      let bot = o.bot; while (bot < y0 + 0.5) bot += o.unit;
      if (ex.some(z => b > z[0] && a < z[1] && (z[2] === undefined || bot < z[3]))) { const z = ex.find(z => b > z[0] && a < z[1]); if (z[3] === undefined) continue; while (bot < z[3] + 0.3) bot += o.unit; }
      if (top - bot < 2) continue;
      holes.push({ u0: a, u1: b, y0: bot, y1: top, D: o.D || 0.32, kind: 'slot' });
    }
    if (o.extra) o.extra(fr, sg, holes);
    wallAt(fr, ta, tb, y0, y1, 0, holes, sg.P.col);
    for (const h of holes) { if (h.kind === 'slot') slotFill(fr, h, o); if (h.post) h.post(); }
    if (o.post) o.post(fr, sg, holes);
  };
  function slotFill(fr, h, o) {
    const d = h.D - 0.03, t = o.jamb || 0.07;
    const q = (a, b, c, e) => fquad(Mt, fr, a, b, c, e, d);
    Mt.col = o.fcol; q(h.u0, h.u0 + t, h.y0, h.y1); q(h.u1 - t, h.u1, h.y0, h.y1);
    Mt.col = o.ccol; q(h.u0 + t, h.u1 - t, h.y1 - o.cap, h.y1);
    Mt.col = o.fcol;
    const um = h.u0 + (h.u1 - h.u0) * 0.36;
    q(um - 0.03, um + 0.03, h.y0, h.y1 - o.cap);
    q(h.u0 + t, h.u1 - t, h.y0, h.y0 + 0.1);
    for (let y = h.y0 + o.unit; y < h.y1 - o.cap - 0.5; y += o.unit) q(h.u0 + t, h.u1 - t, y - o.spand / 2, y + o.spand / 2);
  }
  // rooftop pieces
  function screenBox(x0, x1, z0, z1, y0, y1, o = {}) {
    const S = Cn;   // painted perforated steel: matte, so it reads grey rather than mirroring the sky
    S.col = o.col || K.screen; bx(S, x0, x1, y0, y1 - 0.28, z0, z1);
    S.col = o.rib || K.rib; const sp = o.sp || 1.25, t = 0.05;
    for (let x = x0 + sp; x < x1 - 0.3; x += sp) { bx(S, x - t, x + t, y0, y1 - 0.28, z0 - 0.05, z0); bx(S, x - t, x + t, y0, y1 - 0.28, z1, z1 + 0.05); }
    for (let z = z0 + sp; z < z1 - 0.3; z += sp) { bx(S, x0 - 0.05, x0, y0, y1 - 0.28, z - t, z + t); bx(S, x1, x1 + 0.05, y0, y1 - 0.28, z - t, z + t); }
    // top rail round the open top; inside, the dark deck of the equipment it hides, with fans
    S.col = o.band || K.band; const b = 0.14;
    bx(S, x0 - 0.08, x1 + 0.08, y1 - 0.28, y1, z0 - 0.08, z0 + b); bx(S, x0 - 0.08, x1 + 0.08, y1 - 0.28, y1, z1 - b, z1 + 0.08);
    bx(S, x0 - 0.08, x0 + b, y1 - 0.28, y1, z0 + b, z1 - b); bx(S, x1 - b, x1 + 0.08, y1 - 0.28, y1, z0 + b, z1 - b);
    S.col = '#4a4d4e'; bx(S, x0 + b, x1 - b, y1 - 0.34, y1 - 0.26, z0 + b, z1 - b);   // 2 cm over the screen's own top
    for (let x = x0 + 2.5; x < x1 - 2; x += 4.5) for (let z = z0 + 2.5; z < z1 - 2; z += 5) fan(x, z, y1 - 0.28, 0.7);
  }
  function fan(x, z, y, r = 0.55) {
    Mt.col = K.galv; cyl(Mt, r, r * 1.08, 0.75, x, y, z, 12);
    Mt.col = K.cap; cyl(Mt, r * 0.25, r * 0.95, 0.3, x, y + 0.75, z, 12);
  }
  function stack(x, z, y, h, r = 0.28) { Mt.col = K.galv; cyl(Mt, r, r, h, x, y, z, 10, true); Mt.col = K.cap; cyl(Mt, r * 1.15, r * 1.15, 0.25, x, y + h - 0.25, z, 10); }
  function ahu(x0, x1, z0, z1, y, h, col = K.beige) {
    Mt.col = col; bx(Mt, x0, x1, y + 0.2, y + h, z0, z1);
    Mt.col = K.cap; bx(Mt, x0 + 0.1, x1 - 0.1, y, y + 0.2, z0 + 0.1, z1 - 0.1);
    Mt.col = K.rib; for (let x = x0 + 0.6; x < x1 - 0.3; x += 1.2) bx(Mt, x - 0.03, x + 0.03, y + 0.2, y + h, z0 - 0.03, z0);
  }
  // a run of railing from p to q (x,z) whose foot rises from ya to yb, with posts every ~1.5 m
  function rail(p, q, ya, yb, h = 0.95, col = K.rail) {
    Mt.col = col; const L = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.max(1, Math.round(L / 1.5));
    beam(Mt, [p[0], ya + h, p[1]], [q[0], yb + h, q[1]], 0.05, 0.05);
    beam(Mt, [p[0], ya + 0.45, p[1]], [q[0], yb + 0.45, q[1]], 0.03, 0.03);
    for (let i = 0; i <= n; i++) { const t = i / n; Mt.g.push(kit.tint(kit.box(0.05, h, 0.05, p[0] + (q[0] - p[0]) * t, ya + (yb - ya) * t, p[1] + (q[1] - p[1]) * t), col)); }
  }

  const blds = [];   // [id, world outline, height] for collision

  // ================================================================ Frederick Seitz Materials Research Laboratory
  begin(351, -477, 0.0166);
  {
    const MF = [0, 4.6, 8.6, 12.6], H = 17.5;
    // Goodwin (west) front, u runs south from the north corner: stair hall, loggia
    const ST = [10.6, 15.6], PO = [17.6, 41.4], TR = 0.45;
    const mrl = ribbon({
      floors: MF, wy: [0.9, 2.65], e: 1.4, mull: 1.5,
      excl: (sg) => sg.side === 'W' && sg.P.name === 'front' ? [[ST[0], ST[1]], [PO[0], PO[1], 0, 4.3]] : sg.side === 'E' ? [[6.5, 12.5, 0, 4.3], [27, 29.5, 0, 4.3]] : [],
      extra(fr, sg, holes) {
        if (sg.side === 'W' && sg.P.name === 'front') {
          // full-height dark glazed stair hall, set deep into the front
          const s = { u0: ST[0], u1: ST[1], y0: 0.05, y1: 12.4, D: 0.9, kind: 'cw', rev: { M: Cn, col: C.conc } }; holes.push(s);
          s.post = () => frames(fr, s, 0, { col: K.bronze, mull: 1.25, tr: [0.5, 3.1, 4.6, 5.5, 8.6, 9.5] });
          // the loggia: the ground floor steps back behind square concrete piers
          holes.push({ u0: PO[0], u1: PO[1], y0: 0.05, y1: 4.0, D: 3.4, noGlass: true, rev: { M: Cn, col: C.soffit } });
        }
        if (sg.side === 'E') {   // loading dock and a service door on the parking side
          const d = { u0: 7.5, u1: 11.5, y0: 0.45, y1: 4.0, D: 0.25, noGlass: true, rev: { M: Cn, col: C.conc } }; holes.push(d);
          d.post = () => { Mt.col = K.door; fquad(Mt, fr, d.u0, d.u1, d.y0, d.y1, 0.22); Mt.col = K.rib; for (let y = d.y0 + 0.3; y < d.y1; y += 0.3) fbx(Mt, fr, d.u0, d.u1, y - 0.02, y + 0.02, 0.18, 0.22);
            Cn.col = C.conc; fbx(Cn, fr, 6.5, 12.5, -0.3, 1.1, -3.5, 0); Mt.col = K.black; fbx(Mt, fr, 6.9, 12.1, 0.6, 1.0, -3.6, -3.5);
            for (const u of [6.2, 12.8]) { const p = fr.P(u, 0, -3.8); Mt.g.push(kit.tint(kit.cyl(0.11, 0.11, 1.1, p[0], 0, p[2]), '#c9a227')); } };
          door(fr, holes, 28.25, 1.8, 2.7, { cw: 3.4, cd: 1.6 });
        }
      },
      post(fr, sg) {
        if (sg.side !== 'W' || sg.P.name !== 'front') return;
        // back wall of the loggia: glass entrance wall with a pair of doors
        const back = [{ u0: 18.6, u1: 23.4, y0: 0.6, y1: 3.4, D: 0.12 }, { u0: 24.4, u1: 27.6, y0: 0.47, y1: 3.0, D: 0.12 }, { u0: 30.2, u1: 34.9, y0: TR, y1: 3.4, D: 0.12, noGlass: true }, { u0: 35.6, u1: 40.4, y0: 0.6, y1: 3.4, D: 0.12 }];
        wallAt(fr, PO[0], PO[1], 0.05, 4.0, 3.4, back, R.mrl);
        for (const h of back) if (h.noGlass) doorSet(fr, (h.u0 + h.u1) / 2, 3.4 + h.D, { w: h.u1 - h.u0, h: h.y1 - h.y0, y0: h.y0 }); else frames(fr, h, 3.4, { col: K.bronze, mull: 1.2, tr: [h.y1 - 0.6] });
        // raised floor and terrace
        Cn.col = C.pave; fbx(Cn, fr, PO[0], PO[1], -0.3, TR, -1.8, 3.4);
        Cn.col = C.step; for (let i = 1; i <= 3; i++) fbx(Cn, fr, 29.6, 37.6, -0.3, TR - i * 0.15, -1.8 - i * 0.35, -1.8);
        // square concrete piers (some paired) under a deep concrete fascia
        Cn.col = C.conc;
        for (const u of [18.05, 23.1, 23.85, 29.15, 29.9, 35.2, 35.95, 40.95]) fbx(Cn, fr, u - 0.27, u + 0.27, TR, 3.95, 0.05, 0.6);
        fbx(Cn, fr, PO[0] - 0.3, PO[1] + 0.3, 3.85, 5.24, -0.18, 0.4);   // (4 cm up over the string course: no brick shows between)
        // long ramp along the front up to the terrace, steel railings
        const ra = 4.0, rb = PO[0], d0 = -1.8, d1 = -0.4;
        const P = (u, y, d) => fr.P(u, y, d);
        Cn.col = C.pave;
        quad(Cn, P(ra, 0.02, d0), P(rb, TR, d0), P(rb, TR, d1), P(ra, 0.02, d1), [0, 1, 0]);
        quad(Cn, P(ra, -0.3, d0), P(rb, -0.3, d0), P(rb, TR, d0), P(ra, 0.02, d0), [fr.n[0], 0, fr.n[2]]);
        const p0 = P(ra, 0, d0 - 0.05), p1 = P(rb, 0, d0 - 0.05), q0 = P(ra, 0, d1 + 0.05), q1 = P(rb, 0, d1 + 0.05);
        rail([p0[0], p0[2]], [p1[0], p1[2]], 0.02, TR); rail([q0[0], q0[2]], [q1[0], q1[2]], 0.02, TR);
        const t0 = P(rb, 0, -1.85), t1 = P(29.5, 0, -1.85), t2 = P(37.7, 0, -1.85), t3 = P(PO[1], 0, -1.85), t4 = P(PO[1], 0, -0.2);
        rail([t0[0], t0[2]], [t1[0], t1[2]], TR, TR); rail([t2[0], t2[2]], [t3[0], t3[2]], TR, TR); rail([t3[0], t3[2]], [t4[0], t4[2]], TR, TR);
        // dark yew hedges at the base, bicycle rack by the steps
        const shr = (u, d, h, w) => { const p = P(u, 0, d), q = W(p[0], p[2]); kit.shrub(q[0], 0.04, q[1], h, w, [0.82, 0.92, 0.85]); };
        for (let u = 0.9; u < 3.6; u += 0.9) shr(u, -0.8, 1.0, 1.1);
        for (let u = 38.2; u < 41.2; u += 0.95) shr(u, -2.4, 1.0, 1.1);
        for (let u = 18.4; u < 27; u += 1.05) shr(u, -2.4, 0.8, 1.0);
        Mt.col = K.galv;
        for (let i = 0; i < 5; i++) { const a = P(42.2 - i * 0.8, 0, -3.0), b = P(42.2 - i * 0.8, 0, -3.8); beam(Mt, [a[0], 0.0, a[2]], [a[0], 0.85, a[2]], 0.05, 0.05, [1, 0, 0]); beam(Mt, [b[0], 0.0, b[2]], [b[0], 0.85, b[2]], 0.05, 0.05, [1, 0, 0]); beam(Mt, [a[0], 0.85, a[2]], [b[0], 0.85, b[2]], 0.05, 0.05); }
      },
    });
    // three storeys along Goodwin (as the photos show), the four-storey laboratory block behind
    const bands = (fl) => [[-0.3, 0.45, 0.05], ...fl.map(f => [f + 0.6, f + 0.88, 0.06])];   // the band's top 2 cm under the sills above it
    buildParts([
      { name: 'front', poly: [[-27.75, -21.56], [-14, -21.6], [-14, 21.45], [-28.16, 21.44]], H: 13.2, roof: 12.5, col: R.mrl, style: mrl, bands: bands([4.6, 8.6]) },
      { name: 'lab', poly: [[-14, -21.6], [28.06, -21.74], [28.35, 21.47], [-14, 21.45]], H, roof: 16.8, col: R.mrl, style: mrl, bands: bands([4.6, 8.6, 12.6]) },
    ]);
    // roof: screened mechanical enclosure, lab exhaust stacks, small units
    screenBox(-13, 11, -9, 7, 16.8, 20.6);
    for (let i = 0; i < 6; i++) stack(-12 + i * 4.2, 11.5, 16.8, 3.6, 0.3);
    ahu(15, 21, -14, -10.5, 16.8, 1.8); ahu(-22, -17.5, 11, 15, 12.5, 1.5);
    for (const [x, z] of [[18, 6], [22, 12]]) fan(x, z, 16.8);
    for (const [x, z] of [[-20, -12], [-23, -4], [-18, 3]]) fan(x, z, 12.5);
    Bk.col = R.mrl; bx(Bk, 14, 18, 16.8, 19.4, 9, 13); Cn.col = C.cope; bx(Cn, 13.9, 18.1, 19.4, 19.5, 8.9, 13.1);
    blds.push(['w142439016', 17.5]);
  }
  finish();

  // ================================================================ Superconductivity Center
  begin(330, -525, 0.0166);
  {
    const SF = [0, 4.3, 8.6];
    const sc = ribbon({
      floors: SF, wy: [0.95, 2.6], e: 1.2, mull: 1.4, pier: 6.2, pw: 1.1,
      excl: (sg) => {
        if (sg.P.name === 'arm' && sg.side === 'W' && sg.L > 10) return [[7.6, 10.6, 0, 3.6]];
        if (sg.P.name === 'arm' && sg.side === 'E') return [[1.6, 4.4, 0, 3.6]];
        if (sg.P.name === 'main' && sg.side === 'W') return [[17.0, 20.0, 0, 3.6]];
        return [];
      },
      extra(fr, sg, holes) {
        if (sg.P.name === 'arm' && sg.side === 'W' && sg.L > 10) door(fr, holes, 9.1, 2.0, 2.8);
        if (sg.P.name === 'arm' && sg.side === 'E') door(fr, holes, 3.0, 2.0, 2.8);
        if (sg.P.name === 'main' && sg.side === 'W') door(fr, holes, 18.5, 2.0, 2.8, { cw: 3.6, cd: 1.8 });
      },
    });
    const wx = (z) => -8.08 + (23.07 - z) / 48.2 * 0.5, sz = (x) => 23.07 + (x + 8.08) / 16.19 * 0.27;
    const bands = (H) => [[-0.3, 0.4, 0.05], [4.9, 5.2, 0.06], [9.2, 9.5, 0.06]].filter(b => b[1] < H - 1);
    buildParts([
      { name: 'main', poly: [[wx(-13.4), -13.4], [7.92, -13.4], [8.11, sz(8.11)], [-8.08, 23.07]], H: 13.6, col: R.sc, style: sc, bands: bands(13.6) },
      { name: 'arm', poly: [[wx(-13.4), -13.4], [1.02, -13.4], [-2.0, -30.34], [-9.91, -29.47], [-9.88, -25.17], [-7.58, -25.13]], H: 12.4, col: R.sc, style: sc, bands: bands(12.4) },
      { name: 'link', poly: [[3.61, sz(3.61)], [3.56, 26.76], [-6.55, 26.8], [-6.48, sz(-6.48)]], H: 9.3, col: R.sc, style: sc, bands: bands(9.3) },
    ]);
    ahu(-4, 2, 0, 9, 12.9, 1.8); for (const [x, z] of [[4, -8], [-3, 16], [4, 18]]) fan(x, z, 12.9);
    stack(-5, -10, 12.9, 2.8); stack(-5, -6, 12.9, 2.8);
    blds.push(['w142439023', 13.6]);
  }
  finish();

  // ================================================================ Engineering Sciences Building
  begin(350, -563, 0.0114);
  {
    const so = { sp: 4.2, w: 0.95, bot: 0.5, top: 1.3, unit: 2.95, cap: 0.55, spand: 0.32, fcol: '#b4b9bb', ccol: K.cap, jamb: 0.11 };
    const esb = slots({
      ...so,
      at(sg) {
        const { P, side, L } = sg;
        if (P.name === 'tower' && side === 'S') return [7.4, 11.6, 15.8];
        if (P.name === 'tower' && side === 'N') return [L - 7.4, L - 11.6, L - 15.8];
        if (P.name === 'bay' && side === 'W') return [2.9, 6.6, 12.2, 15.9];
        return null;
      },
      excl(sg) {
        const { P, side, S } = sg;
        if (P.name === 'rest' && side === 'N' && S.mid[0] > -13.5 && S.mid[0] < 0) return [[S.L / 2 - 2.2, S.L / 2 + 2.2, 0, 3.4]];
        if (P.name === 'rest' && side === 'S' && S.mid[0] > 29 && S.mid[0] < 43) return [[3.5, 8.5, 0, 4.3]];
        if (P.name === 'rest' && side === 'N' && S.mid[0] > 5 && S.mid[0] < 40) return [[20.4, 23.6, 0, 3.4]];
        return [];
      },
      extra(fr, sg, holes) {
        const { P, side, L, S } = sg;
        if (P.name === 'tower' && (side === 'S' || side === 'N')) {
          const [a, b] = side === 'S' ? [0.6, 4.0] : [L - 4.0, L - 0.6], m = (a + b) / 2;
          for (const [u0, u1] of [[a, m - 0.06], [m + 0.06, b]]) { const h = { u0, u1, y0: 14.6, y1: 17.4, D: 0.12, noGlass: true }; holes.push(h); h.post = () => louvre(fr, h, K.louv, '#3c2a24'); }
          Mt.col = K.cap; fbx(Mt, fr, a + 0.4, a + 0.7, 13.2, 13.5, -0.02, 0.1);
        }
        if (P.name === 'bay' && side === 'W') {
          door(fr, holes, L / 2, 3.2, 3.0, { cw: 6.0, cd: 2.6 });
          holes.push({ u0: L / 2 - 0.45, u1: L / 2 + 0.45, y0: 4.5, y1: P.H - 1.3, D: 0.32, kind: 'slot' });
        }
        if (P.name === 'rest' && side === 'N' && S.mid[0] > -13.5 && S.mid[0] < 0) door(fr, holes, L / 2, 3.6, 3.0, { cw: 7.0, cd: 3.0 });
        if (P.name === 'rest' && side === 'N' && S.mid[0] > 5 && S.mid[0] < 40) door(fr, holes, 22.0, 1.8, 2.7, { cw: 3.4, cd: 1.6 });
        if (P.name === 'rest' && side === 'S' && S.mid[0] > 29 && S.mid[0] < 43) {
          const d = { u0: 4.0, u1: 8.0, y0: 1.1, y1: 4.0, D: 0.25, noGlass: true, rev: { M: Cn, col: C.conc } }; holes.push(d);
          d.post = () => { Mt.col = K.door; fquad(Mt, fr, d.u0, d.u1, d.y0, d.y1, 0.22); Mt.col = K.rib; for (let y = d.y0 + 0.3; y < d.y1; y += 0.3) fbx(Mt, fr, d.u0, d.u1, y - 0.02, y + 0.02, 0.18, 0.22);
            Cn.col = C.conc; fbx(Cn, fr, 3.0, 9.0, -0.3, 1.1, -3.2, 0); Mt.col = K.black; fbx(Mt, fr, 3.4, 8.6, 0.6, 1.0, -3.3, -3.2);
            Cn.col = C.conc; fbx(Cn, fr, 2.6, 9.4, 4.4, 4.7, -3.4, 0); };
        }
      },
    });
    const tower = [[-49.22, -14.66], [-30.55, -14.66], [-30.55, 12.7], [-49.22, 12.7]];
    const bay = [[-53.8, -10.22], [-49.22, -10.22], [-49.22, 8.58], [-53.8, 8.58]];
    const rest = [[-30.55, -10.38], [-26.1, -10.4], [-26.1, -7.68], [-13.04, -7.65], [-13.08, -19.15], [-0.28, -18.9], [-0.22, -6.7], [41.68, -6.43], [41.71, -17.93], [54.31, -17.88], [54.33, 6.22], [42.33, 5.98], [42.3, 17.48], [29.6, 17.44], [29.64, 5.74], [3.13, 5.94], [2.89, 18.33], [-13.61, 18.15], [-13.56, 5.25], [-22.66, 5.24], [-22.59, 7.44], [-30.55, 8.35]];
    buildParts([
      { name: 'tower', poly: tower, H: 19.4, roof: 18.6, col: R.esb, style: esb },
      { name: 'bay', poly: bay, H: 17.8, roof: 17.1, col: R.esb, style: esb },
      { name: 'rest', poly: rest, H: 16.6, roof: 15.9, col: R.esb, style: esb, roofCol: C.roof2 },
    ]);
    Mt.col = '#a3271d'; bx(Mt, -43.1, -42.75, 12.4, 12.75, 12.7, 12.76);   // the small red box high on the south face
    // tower: big perforated-metal mechanical screen with a white panel end (west) and a dark corner (east)
    screenBox(-44.2, -32.9, -13.0, 11.0, 18.6, 22.7);
    Cn.col = K.white; bx(Cn, -47.7, -44.18, 18.58, 22.5, -13.0, 11.0);   // ends 2 cm inside the screen, off the plane of its ribs; its foot 2 cm under the screen's
    Cn.col = '#bfc2c2'; for (let z = -12.0; z < 10.5; z += 1.0) bx(Cn, -47.75, -47.7, 18.6, 22.5, z - 0.03, z + 0.03);
    Cn.col = '#4c5052'; bx(Cn, -32.92, -32.2, 18.58, 22.74, -13.0, 11.0);   // 4 cm over the rail that runs into it; its foot 2 cm under the screen's
    // lower wings: fans, air handlers, duct runs, an elevator penthouse
    ahu(8, 20, -4.5, 2.5, 15.9, 2.2); ahu(44, 52, -14, -8, 15.9, 2.0); ahu(-10, -3, -16, -11, 15.9, 1.8);
    Mt.col = K.duct; beam(Mt, [7, 17.0, -1], [-11, 17.0, -1], 0.9, 0.9); beam(Mt, [21, 17.0, -1], [41, 17.0, -1], 0.9, 0.9);
    for (const [x, z] of [[-20, -1], [-6, 12], [32, 10], [38, 14], [48, 2], [26, 2], [12, 4.5]]) fan(x, z, 15.9);
    for (const x of [-24, -17, 26, 34]) stack(x, -5, 15.9, 3.0, 0.3);
    Bk.col = R.esb; bx(Bk, -10, -5.5, 15.9, 19.0, 6, 10); Cn.col = C.cope; bx(Cn, -10.1, -5.4, 19.0, 19.1, 5.9, 10.1);
    blds.push(['w142439013', 19.4]);
  }
  finish();

  // ================================================================ Advanced Computation Building
  begin(443, -567, 0.0227);
  {
    // 1971 west half: narrower slots, one window per floor in each
    const acbW = slots({ sp: 3.3, w: 0.75, bot: 0.8, top: 1.4, unit: 4.4, cap: 0.4, spand: 1.1, fcol: K.bronze, ccol: K.cap, D: 0.28,
      excl: (sg) => sg.side === 'S' ? [[11.0, 15.0, 0, 3.4]] : [],
      extra(fr, sg, holes) { if (sg.side === 'S') door(fr, holes, 13.0, 2.0, 2.8, { cw: 3.8, cd: 1.8 }); } });
    // glazed entrance pavilion on Springfield
    const acbV = (fr, sg) => {
      const holes = [];
      if (sg.side === 'N') {
        const h = { u0: sg.ta + 0.5, u1: sg.tb - 0.5, y0: 0.05, y1: 8.0, D: 0.25, kind: 'cw', rev: { M: Mt, col: K.alum } }; holes.push(h);
        wallAt(fr, sg.ta, sg.tb, sg.y0, sg.y1, 0, holes, sg.P.col);
        frames(fr, h, 0, { col: K.alum, mull: 1.5, tr: [2.9, 3.6, 5.8] });
        const u = (sg.ta + sg.tb) / 2, bay = (h.u1 - h.u0) / Math.round((h.u1 - h.u0) / 1.5);   // the doors take the middle three bays
        doorSet(fr, u, h.D - 0.04, { w: 3 * bay + 0.07, h: 2.85, y0: 0.08 }, K.alum);
        Mt.col = K.alum; fbx(Mt, fr, u - 3.5, u + 3.5, 3.6, 3.9, -2.6, 0);
        Cn.col = C.step; fbx(Cn, fr, u - 4, u + 4, -0.25, 0.08, -3.0, 0);
      } else {
        if (sg.tb - sg.ta > 4) holes.push({ u0: sg.ta + 1.5, u1: sg.tb - 1.5, y0: 1.0, y1: 7.6, D: 0.25 });
        wallAt(fr, sg.ta, sg.tb, sg.y0, sg.y1, 0, holes, sg.P.col);
        for (const h of holes) frames(fr, h, 0, { col: K.alum, mull: 1.4, tr: [3.6, 5.3] });
      }
    };
    // recessed glass entry between the two halves
    const acbN = (fr, sg) => {
      const holes = [];
      if (sg.side === 'N') {
        const h = { u0: sg.ta + 0.3, u1: sg.tb - 0.3, y0: 0.02, y1: 10.4, D: 0.2, kind: 'cw', rev: { M: Mt, col: K.alum } }; holes.push(h);
        wallAt(fr, sg.ta, sg.tb, sg.y0, sg.y1, 0, holes, sg.P.col);
        frames(fr, h, 0, { col: K.alum, mull: 1.3, tr: [2.6, 3.4, 6.9, 7.6] });
        Mt.col = K.alum; fbx(Mt, fr, sg.ta, sg.tb, 3.45, 3.7, -2.55, 0);
      } else wallAt(fr, sg.ta, sg.tb, sg.y0, sg.y1, 0, holes, sg.P.col);
    };
    // the c. 2000 NCSA half: brick with punched office windows, air-intake louvres low down and a metal panel frieze
    const acbE = (fr, sg) => {
      const { ta, tb, y0, y1, L, side } = sg, holes = [], FT = y1 - 1.8;
      const offices = side === 'N' ? [0.5, 12] : side === 'S' ? [L - 12, L - 0.5] : side === 'W' ? [0, L] : [0, 0];
      for (const f of [4.6, 9.2]) for (let u = 1.9; u < L - 1.4; u += 3.2) {
        if (u < offices[0] + 1 || u > offices[1] - 1 || u - 1 < ta + 0.4 || u + 1 > tb - 0.4 || f + 1.0 < y0 + 0.3) continue;
        holes.push({ u0: u - 1.0, u1: u + 1.0, y0: f + 1.0, y1: f + 2.9, D: 0.22, kind: 'pw' });
      }
      if (side !== 'W') for (let u = 4; u < L - 3; u += 6.4) {
        if (u > offices[0] - 1.5 && u < offices[1] + 1.5) continue; if (u - 1.3 < ta + 0.4 || u + 1.3 > tb - 0.4 || y0 > 0) continue;
        const h = { u0: u - 1.3, u1: u + 1.3, y0: 0.6, y1: 3.0, D: 0.12, noGlass: true }; holes.push(h); h.post = () => louvre(fr, h, K.galv, '#2e3031');
      }
      if (side === 'E' && y0 < 0) door(fr, holes, 23.0, 1.8, 2.7, { cw: 3.2, cd: 1.5 });
      wallAt(fr, ta, tb, y0, Math.max(y0 + 0.1, FT), 0, holes.filter(h => h.y1 < FT), sg.P.col);
      for (const h of holes) { if (h.kind === 'pw') { frames(fr, h, 0, { col: K.alum, mull: 1.0, tr: [h.y0 + 1.3] }); Cn.col = C.conc; fbx(Cn, fr, h.u0 - 0.1, h.u1 + 0.1, h.y0 - 0.14, h.y0, -0.08, 0.05); } if (h.post) h.post(); }
      if (FT > y0) { Mt.col = K.band; fquad(Mt, fr, ta, tb, FT, y1, -0.06); Mt.col = K.rib; for (let u = Math.ceil(ta / 2.4) * 2.4; u < tb - 0.1; u += 2.4) fbx(Mt, fr, u - 0.03, u + 0.03, FT, y1, -0.1, -0.06); fbx(Mt, fr, ta, tb, FT - 0.05, FT + 0.05, -0.12, -0.04); }
    };
    buildParts([
      { name: 'V', poly: [[-16.9, -18.29], [-4.99, -18.32], [-4.99, -12.12], [-16.9, -12.12]], H: 8.8, roof: 8.2, col: R.acbW, style: acbV },
      { name: 'W', poly: [[-27.4, -13.63], [-16.9, -13.6], [-16.9, -12.12], [-1.25, -12.12], [-1.25, 16.57], [-27.28, 16.58]], H: 15.2, roof: 14.5, col: R.acbW, style: acbW, bands: [[-0.3, 0.5, 0.05]] },
      { name: 'N', poly: [[-1.25, -9.53], [3.25, -9.53], [3.25, 16.55], [-1.25, 16.57]], H: 12.6, roof: 12.0, col: R.acbE, style: acbN },
      { name: 'E', poly: [[3.25, -12.05], [27.68, -12.07], [27.63, 16.53], [3.25, 16.55]], H: 16.4, roof: 15.7, col: R.acbE, style: acbE, bands: [[-0.3, 0.45, 0.05], [4.3, 4.55, 0.05]] },
    ]);
    // data-centre chillers on the east roof, air handlers on the west roof
    for (const z of [-8, -1.5, 5]) {
      Mt.col = K.chiller; bx(Mt, 8, 22, 15.7, 17.9, z, z + 2.6);
      Mt.col = K.fan; for (let x = 9.6; x < 21.5; x += 2.4) cyl(Mt, 0.95, 0.95, 0.18, x, 17.9, z + 1.3, 14);
      Mt.col = K.cap; bx(Mt, 8.1, 21.9, 15.72, 16.3, z - 0.02, z + 2.62);
    }
    Mt.col = K.duct; beam(Mt, [6, 16.4, 9.5], [24, 16.4, 9.5], 0.6, 0.6); beam(Mt, [6, 16.4, 11], [24, 16.4, 11], 0.6, 0.6);
    ahu(-24, -15, -9, -4, 14.5, 2.2); ahu(-12, -5, 6, 12, 14.5, 1.8);
    for (const [x, z] of [[-22, 8], [-8, -8], [-20, 13], [24, -9]]) fan(x, z, x > 0 ? 15.7 : 14.5);
    // standby generator in a weatherproof enclosure beside the east wall, on a concrete pad
    Cn.col = C.pave; bx(Cn, 29.2, 33.6, -0.3, 0.15, -3.5, 11.5);
    Mt.col = K.beige; bx(Mt, 29.6, 33.2, 0.15, 3.5, -3, 11);
    Mt.col = K.rib; for (let z = -2.4; z < 10.8; z += 1.1) bx(Mt, 33.2, 33.24, 0.4, 3.3, z - 0.03, z + 0.03);
    Mt.col = K.cap; bx(Mt, 29.5, 33.3, 3.5, 3.6, -3.1, 11.1); stack(31.4, 9.5, 3.6, 1.6, 0.25);
    colBox(29.2, 33.6, -3.5, 11.5, 3.6);
    blds.push(['w142439009', 16.4]);
  }
  finish();

  // ================================================================ Public Safety Building
  begin(316, -624, 0.0137);
  {
    const PF = [0, 4.4, 8.8];
    const psb = (fr, sg) => {
      const { ta, tb, y0, y1, L, side } = sg, holes = [];
      const n = Math.floor((L - 3) / 3.1) + 1, u0 = L / 2 - (n - 1) / 2 * 3.1;
      const ent = side === 'S' ? [L / 2 - 3.6, L / 2 + 3.6] : side === 'N' ? [4.5, 17.5] : null;
      for (const f of PF) for (let k = 0; k < n; k++) {
        const u = u0 + k * 3.1;
        if (f === 0 && ent && u > ent[0] - 1 && u < ent[1] + 1) continue;
        if (u - 0.8 < ta + 0.4 || u + 0.8 > tb - 0.4 || f + 1.0 < y0 + 0.3) continue;
        holes.push({ u0: u - 0.8, u1: u + 0.8, y0: f + 1.0, y1: f + 3.0, D: 0.22, kind: 'pw' });
      }
      if (side === 'S') door(fr, holes, L / 2, 3.4, 3.1, { canopy: false });
      if (side === 'N') for (const u of [7.5, 13.5]) {
        const d = { u0: u - 1.9, u1: u + 1.9, y0: 0.02, y1: 3.4, D: 0.25, noGlass: true, rev: { M: Cn, col: C.conc } }; holes.push(d);
        d.post = () => { Mt.col = K.door; fquad(Mt, fr, d.u0, d.u1, d.y0, d.y1, 0.22); Mt.col = K.rib; for (let y = d.y0 + 0.4; y < d.y1; y += 0.4) fbx(Mt, fr, d.u0, d.u1, y - 0.02, y + 0.02, 0.18, 0.22);
          Mt.col = '#c9a227'; for (const s of [-1, 1]) { const p = fr.P(u + s * 2.3, 0, -0.4); Mt.g.push(kit.tint(kit.cyl(0.12, 0.12, 1.1, p[0], 0, p[2]), '#c9a227')); } };
      }
      if (side === 'N') door(fr, holes, 20.5, 1.0, 2.4, { cw: 2.0, cd: 1.2, leaves: 1 });
      wallAt(fr, ta, tb, y0, y1, 0, holes, sg.P.col);
      for (const h of holes) {
        if (h.kind === 'pw') { frames(fr, h, 0, { col: K.bronze, mull: 0, tr: [h.y0 + 1.35] }); Cn.col = C.conc; fbx(Cn, fr, h.u0 - 0.12, h.u1 + 0.12, h.y0 - 0.16, h.y0, -0.08, 0.04); Cn.col = C.conc; fbx(Cn, fr, h.u0 - 0.12, h.u1 + 0.12, h.y1, h.y1 + 0.22, -0.03, 0.02); }
        if (h.post) h.post();
      }
      if (side === 'S' && y0 < 0) {
        // entrance canopy on two round columns, steps, a lit sign band
        const u = L / 2, cw = 8.4, cd = 2.5;
        Cn.col = C.conc; fbx(Cn, fr, u - cw / 2, u + cw / 2, 3.35, 3.85, -cd, 0);
        Mt.col = K.cap; fbx(Mt, fr, u - cw / 2 - 0.02, u + cw / 2 + 0.02, 3.85, 3.95, -cd - 0.02, 0);
        for (const s of [-1, 1]) { const p = fr.P(u + s * (cw / 2 - 0.5), 0, -cd + 0.5); Cn.col = C.conc; Cn.g.push(kit.tint(kit.cyl(0.22, 0.22, 3.35, p[0], 0, p[2], 12), C.conc)); }
        Cn.col = C.step; fbx(Cn, fr, u - cw / 2, u + cw / 2, -0.25, 0.12, -cd, 0);
        Mt.col = K.blue; fbx(Mt, fr, u - 2.6, u + 2.6, 3.45, 3.75, -cd - 0.06, -cd + 0.02);
      }
    };
    const poly = [[-19.26, 11.44], [-19.24, -11.46], [19.86, -11.53], [19.84, 11.47]];
    buildParts([{ poly, H: 14.0, roof: 13.3, col: R.psb, style: psb, bands: [[-0.3, 0.5, 0.05], [4.3, 4.55, 0.05], [8.7, 8.95, 0.05]] }]);
    // roof: lattice radio mast with antennas and a dish, air handlers
    {
      const x0 = 12, z0 = -5, y0 = 13.3, H = 13, r = 0.55, legs = [0, 1, 2].map(i => [x0 + Math.cos(i * 2.094) * r, z0 + Math.sin(i * 2.094) * r]);
      Mt.col = K.mast;
      for (const [x, z] of legs) beam(Mt, [x, y0, z], [x, y0 + H, z], 0.07, 0.07, [1, 0, 0]);
      for (let k = 0; k < 12; k++) {
        const ya = y0 + k * H / 12, yb = ya + H / 12;
        for (let i = 0; i < 3; i++) { const a = legs[i], b = legs[(i + 1) % 3]; beam(Mt, [a[0], ya, a[1]], [b[0], yb, b[1]], 0.03, 0.03); if (k % 2 === 0) beam(Mt, [a[0], yb, a[1]], [b[0], yb, b[1]], 0.03, 0.03); }
      }
      cyl(Mt, 0.03, 0.03, 4, x0, y0 + H, z0, 5);
      for (const [dx, dz, h] of [[0.6, 0, 3], [-0.4, 0.5, 2.4]]) cyl(Mt, 0.03, 0.03, h, x0 + dx, y0 + H - 1, z0 + dz, 5);
      Mt.col = K.white; add(Mt, new THREE.CylinderGeometry(0.55, 0.55, 0.35, 14).rotateZ(Math.PI / 2).translate(x0 - 0.75, y0 + H - 2.5, z0));
      add(Mt, new THREE.CylinderGeometry(0.4, 0.4, 0.3, 12).rotateX(Math.PI / 2).translate(x0, y0 + H - 4.5, z0 + 0.65));
      Bk.col = R.psb; bx(Bk, 9.5, 14.5, 13.3, 13.9, -7.5, -2.5);
    }
    ahu(-14, -5, -6, 0, 13.3, 2.0); ahu(-2, 5, 3, 8, 13.3, 1.6); fan(-15, 6, 13.3); fan(5, -7, 13.3);
    // three flagpoles on the Goodwin lawn
    for (const z of [9, 6.5, 4]) {
      const x = -23.5;
      Mt.col = K.galv; cyl(Mt, 0.06, 0.1, 10.5, x, 0, z, 8); Mt.col = '#c9b45a'; add(Mt, new THREE.SphereGeometry(0.14, 8, 6).translate(x, 10.6, z));
      Cn.col = C.conc; cyl(Cn, 0.45, 0.5, 0.2, x, -0.1, z, 10);
      kit.collideCircle(...W(x, z), 0.3, 10);
    }
    blds.push(['w243732569', 14.0]);
  }
  finish();

  // ================================================================ grounds (world coordinates)
  begin(0, 0, 0);
  {
    // brown University of Illinois signs on the lawns (blue header, orange end blocks)
    const sign = (x, z, ang, w = 2.0, h = 1.25) => {
      const g = (M, col, w0, w1, y0, y1, d0, d1) => { M.col = col; const b = new THREE.BoxGeometry(w1 - w0, y1 - y0, d1 - d0).translate((w0 + w1) / 2, (y0 + y1) / 2, (d0 + d1) / 2); b.rotateY(ang); b.translate(x, 0, z); add(M, b); };
      for (const u of [-w / 2 - 0.05, w / 2 + 0.05]) g(Mt, K.board, u - 0.05, u + 0.05, 0, 0.6 + h, -0.05, 0.05);
      g(Mt, K.board, -w / 2, w / 2, 0.55, 0.55 + h, -0.06, 0.06);
      g(Mt, K.blue, -w / 2 + 0.05, w / 2 - 0.05, 0.55 + h - 0.32, 0.55 + h - 0.05, -0.08, 0.08);
      for (const u of [-w / 2 + 0.2, w / 2 - 0.2]) g(Mt, K.orange, u - 0.1, u + 0.1, 0.55 + h - 0.3, 0.55 + h - 0.07, -0.09, 0.09);
      g(Mt, '#ddd8cc', -w / 2 + 0.25, w / 2 - 0.25, 0.55 + h * 0.42, 0.55 + h * 0.48, -0.065, 0.065);
      g(Mt, '#ddd8cc', -w / 2 + 0.35, w / 2 - 0.35, 0.55 + h * 0.3, 0.55 + h * 0.35, -0.065, 0.065);
    };
    sign(291.5, -478, Math.PI / 2 - 0.25);          // Frederick Seitz Materials Research Laboratory
    sign(304, -517, Math.PI / 2 + 0.6);             // Center for Microanalysis of Materials
    sign(288.5, -536, Math.PI / 2 + 0.3);           // Engineering Sciences Building
    sign(289, -546.5, Math.PI / 2 + 0.3);           // Aerodynamics Research Laboratory
    sign(289.5, -613, Math.PI / 2, 2.4, 1.3);       // Public Safety
    // black posts and chain swags along the Goodwin walk in front of the MRL
    Mt.col = K.black;
    let prev = null;
    for (let i = 0; i <= 16; i++) {
      const z = -458.5 - i * 2.6, x = 289.6;
      if (z < -476 && z > -481) { prev = null; continue; }       // gap at the entrance walk
      Mt.g.push(kit.tint(kit.box(0.09, 0.85, 0.09, x, 0, z), K.black)); Mt.g.push(kit.tint(kit.box(0.13, 0.06, 0.13, x, 0.85, z), K.black));
      if (prev !== null) { const zm = (z + prev) / 2; beam(Mt, [x, 0.75, prev], [x, 0.55, zm], 0.025, 0.025, [1, 0, 0]); beam(Mt, [x, 0.55, zm], [x, 0.75, z], 0.025, 0.025, [1, 0, 0]); }
      prev = z;
    }
    // stone bench and a bollard light in front of the ESB tower
    Cn.col = C.step; bx(Cn, 299.5, 302.3, 0, 0.45, -538.6, -538.0); bx(Cn, 299.7, 300.0, 0, 0.42, -538.55, -538.05); bx(Cn, 301.8, 302.1, 0, 0.42, -538.55, -538.05);
    Mt.col = K.black; cyl(Mt, 0.13, 0.13, 1.1, 305, 0, -537.6, 8); Mt.col = '#e8e4d8'; cyl(Mt, 0.14, 0.14, 0.25, 305, 1.1, -537.6, 8);
    // bike racks: ESB west door and PSB
    Mt.col = K.galv;
    for (const [bx0, bz0, n, dx, dz] of [[292.5, -568, 4, 0, 0.9], [338.5, -617, 4, 0, 0.9]]) for (let i = 0; i < n; i++) {
      const xa = bx0 + i * dx, za = bz0 + i * dz, ox = dz ? 0.7 : 0, oz = dx ? 0.7 : 0;
      beam(Mt, [xa, 0, za], [xa, 0.85, za], 0.05, 0.05, [1, 0, 0]); beam(Mt, [xa + ox, 0, za + oz], [xa + ox, 0.85, za + oz], 0.05, 0.05, [1, 0, 0]); beam(Mt, [xa, 0.85, za], [xa + ox, 0.85, za + oz], 0.05, 0.05);
    }
    // mulch beds under the shrubs at the ESB entrance and the PSB front
    Cn.col = C.mulch; bx(Cn, 292.2, 295.4, 0, 0.04, -557.5, -553.5); bx(Cn, 292.2, 295.4, 0, 0.04, -574.5, -570.5);
  }
  finish();

  // ---------------------------------------------------------------- planting (world coordinates)
  for (const [x, z] of [[297, -463], [301, -470.5], [296, -485.5], [302, -495], [306, -468.5], [295.5, -503], [300.5, -509]]) kit.tree(x, 0, z, 6.5, 'orn');
  for (const [x, z, h] of [[292, -545.5, 15], [312, -536.5, 9]]) kit.tree(x, 0, z, h, h > 12 ? 'maple' : 'orn');
  kit.tree(303.5, 0, -544.5, 10, 'conifer');
  for (const [x, z] of [[289.5, -627], [289.5, -634], [420, -588.5], [447, -589]]) kit.tree(x, 0, z, 9, 'maple');
  // foundation shrubs: ESB west entrance, ESB Springfield entrance, ACB pavilion, PSB front
  const hedge = (x0, z0, x1, z1, h, step = 1.0) => { const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(L / step)); for (let i = 0; i <= n; i++) kit.shrub(x0 + (x1 - x0) * i / n, 0.04, z0 + (z1 - z0) * i / n, h + Math.sin(i * 1.7) * 0.08, 1.15, [0.84, 0.93, 0.86]); };
  hedge(293.5, -557, 293.5, -554, 0.9); hedge(293.5, -574, 293.5, -571, 0.9);
  hedge(337.6, -583.4, 339.6, -583.4, 0.9); hedge(347.2, -583.4, 349.2, -583.4, 0.9);
  hedge(423, -586.0, 425.3, -586.0, 0.8); hedge(439.0, -586.2, 441.5, -586.2, 0.8);
  hedge(298, -611, 308, -611.1, 0.85); hedge(324.5, -611.4, 334.5, -611.5, 0.85);

  // ---------------------------------------------------------------- collision on the OSM outlines
  for (const [id, h] of blds) { const f = kit.footprint(id); if (f) for (const p of f.parts.length ? f.parts : [f]) kit.collidePoly(p.outer, h); }

  // ---------------------------------------------------------------- materials and meshes
  const brick = kit.material({ color: '#ffffff', kind: 0, vertexColors: true });
  const conc = kit.material({ color: '#ffffff', kind: 2, rough: 0.9, vertexColors: true });
  const glass = kit.material({ color: '#1d262b', kind: 4 });
  const metal = kit.material({ color: '#ffffff', kind: 5, rough: 0.55, metal: 0.4, vertexColors: true });
  const group = new THREE.Group();
  group.add(kit.merge(OUT.Bk, brick), kit.merge(OUT.Cn, conc), kit.merge(OUT.Gl, glass), kit.merge(OUT.Mt, metal));
  return { object: group };
}
