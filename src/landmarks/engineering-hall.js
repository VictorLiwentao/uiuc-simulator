// Engineering Hall (1894), on the north side of Green Street behind a lawn, with the Boneyard Creek at its back.
// Italian Renaissance revival: buff brick over a ground storey of banded-rusticated limestone, deep cornices and
// grey slate hipped roofs. A T-plan: the four-storey central block, five bays wide, runs from the Green Street front
// back to the Boneyard; low connecting bays and two three-storey end pavilions, each under its own hipped roof with
// a pedimented dormer, complete the long south front. Modelled from photos: on the central block, broad corner
// piers and brick pilasters with terra cotta capitals, tall rectangular second-floor windows with transoms,
// round-arched third-floor windows under brick archivolts, a terra cotta band, an attic of small framed windows
// between pilaster strips, and a modillion cornice under a truncated hipped roof flanked by two tall chimneys.
// The south entrance is a projecting rusticated limestone frontispiece with a round arch, keystone and an
// entablature hood, under the carved panel "COLLEGE OF ENGINEERING", with steps between two iron lanterns; the
// Boneyard front has a door with a hood and an iron balcony above. The pavilions group four windows on each front
// (rectangular below, an arcade of round-arched windows on top) under a plain brick frieze and cornice.
export const meta = { name: 'Engineering Hall', osm: ['w137624122'] };

export function build(kit) {
  const { THREE } = kit;
  const V3 = THREE.Vector3;

  // ---------------------------------------------------------------- material buckets (vertex-tinted per colour)
  const mk = () => ({ g: [], t: [] });
  const maps = { bk: new Map(), st: new Map(), gl: new Map(), rf: new Map() };
  const B = (m, hex) => { let b = maps[m].get(hex); if (!b) maps[m].set(hex, b = mk()); return b; };
  const Bk = B('bk', '#bb9672'), Ba = B('bk', '#a77d5a');                         // buff face brick, arch voussoirs
  const Ls = B('st', '#b9b5a6'), Tc = B('st', '#c4a682'), Wh = B('st', '#ebe7de');  // limestone, buff terra cotta, white sash
  const Lj = B('st', '#7b766a');                                                   // shadowed rustication joints
  const Lt = B('st', '#6a6459'), Wd = B('st', '#4a3322');                           // cut lettering, door wood
  const Gl = B('gl', '#1d262b');                                                   // glass
  const Sl = B('rf', '#59616a'), Dk = B('rf', '#6c7174'), Ir = B('rf', '#1c1e20'); // slate, flashing / deck, black iron

  // ---------------------------------------------------------------- low-level helpers
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const crs = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  function tri(M, a, b, c, hint) {
    if (hint && dot(crs(sub(b, a), sub(c, a)), hint) < 0) M.t.push(...a, ...c, ...b); else M.t.push(...a, ...b, ...c);
  }
  function quad(M, a, b, c, d, hint) { tri(M, a, b, c, hint); tri(M, a, c, d, hint); }
  const bx = (M, x0, x1, y0, y1, z0, z1) => M.g.push(kit.box(x1 - x0, y1 - y0, z1 - z0, (x0 + x1) / 2, y0, (z0 + z1) / 2));
  const rr = (x0, x1, z0, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
  const ext = (M, ring, y0, y1, off = 0) => M.g.push(kit.extrude(off ? kit.offset(ring, off) : ring, y0, y1));
  function beam(M, p, q, a, b, up = [0, 1, 0]) {
    const P = new V3(...p), Q = new V3(...q), L = P.distanceTo(Q);
    const g = new THREE.BoxGeometry(a, b, L);
    g.applyMatrix4(new THREE.Matrix4().lookAt(P, Q, new V3(...up)));
    g.translate((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2); M.g.push(g);
  }
  // A wall plane: origin (px,pz) is its left end seen from outside, (nx,nz) the outward normal; u runs along it.
  // P(u, y, dep): dep > 0 is behind the face, dep < 0 in front.
  function frame(px, pz, nx, nz) {
    const dx = nz, dz = -nx;
    const m = new THREE.Matrix4().makeBasis(new V3(dx, 0, dz), new V3(0, 1, 0), new V3(nx, 0, nz)).setPosition(px, 0, pz);
    return { m, n: [nx, 0, nz], d: [dx, 0, dz], P: (u, y, dep = 0) => [px + dx * u - nx * dep, y, pz + dz * u - nz * dep] };
  }
  // raw box in wall space with only the listed faces (f front, b bottom, t top, l left, r right); z measured outward
  function wb(M, fr, u0, u1, y0, y1, zb, zf, faces) {
    const P = (u, y, z) => fr.P(u, y, -z), n = fr.n, d = fr.d;
    if (faces.includes('f')) quad(M, P(u0, y0, zf), P(u1, y0, zf), P(u1, y1, zf), P(u0, y1, zf), n);
    if (faces.includes('b')) quad(M, P(u0, y0, zb), P(u1, y0, zb), P(u1, y0, zf), P(u0, y0, zf), [0, -1, 0]);
    if (faces.includes('t')) quad(M, P(u0, y1, zb), P(u1, y1, zb), P(u1, y1, zf), P(u0, y1, zf), [0, 1, 0]);
    if (faces.includes('l')) quad(M, P(u0, y0, zb), P(u0, y0, zf), P(u0, y1, zf), P(u0, y1, zb), [-d[0], 0, -d[2]]);
    if (faces.includes('r')) quad(M, P(u1, y0, zb), P(u1, y0, zf), P(u1, y1, zf), P(u1, y1, zb), d);
  }
  const q2 = (M, fr, u0, u1, y0, y1, dep) => quad(M, fr.P(u0, y0, dep), fr.P(u1, y0, dep), fr.P(u1, y1, dep), fr.P(u0, y1, dep), fr.n);
  function holePts(h) {
    const a = h.u - h.w / 2, b = h.u + h.w / 2;
    if (!h.arch) return [[a, h.y0], [b, h.y0], [b, h.y1], [a, h.y1]];
    const r = h.w / 2, s = h.seg || 6, p = [[a, h.y0], [b, h.y0]];
    for (let i = 0; i <= s; i++) { const t = i / s * Math.PI; p.push([h.u + Math.cos(t) * r, h.y1 + Math.sin(t) * r]); }
    return p;
  }
  const shapeOf = (pts) => new THREE.Shape(pts.map(([u, y]) => new THREE.Vector2(u, y)));
  function flat(M, fr, pts, dep) { const g = new THREE.ShapeGeometry(shapeOf(pts)); g.translate(0, 0, -dep); g.applyMatrix4(fr.m); M.g.push(g); }
  // wall plane at depth dep0 with openings; each opening gets reveals from rev0 back to its depth D, and glass there
  function wall(M, fr, u0, u1, y0, y1, holes, dep0 = 0, rev0 = dep0) {
    const sh = shapeOf([[u0, y0], [u1, y0], [u1, y1], [u0, y1]]);
    for (const h of holes) sh.holes.push(new THREE.Path(holePts(h).map(([u, y]) => new THREE.Vector2(u, y))));
    const g = new THREE.ShapeGeometry(sh); g.translate(0, 0, -dep0); g.applyMatrix4(fr.m); M.g.push(g);
    for (const h of holes) {
      const p = holePts(h), n = p.length, D = h.D ?? 0.26;
      let cu = 0, cy = 0; for (const [u, y] of p) { cu += u; cy += y; } cu /= n; cy /= n;
      for (let i = 0; i < n; i++) {
        const a = p[i], b = p[(i + 1) % n], mu = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
        quad(h.revealM || M, fr.P(a[0], a[1], rev0), fr.P(b[0], b[1], rev0), fr.P(b[0], b[1], D), fr.P(a[0], a[1], D), [fr.d[0] * (cu - mu), cy - my, fr.d[2] * (cu - mu)]);
      }
      if (!h.noGlass) flat(Gl, fr, p, D);
    }
  }
  // half-annulus standing proud of a wall (archivolts), outer and inner edges closed
  function archRing(M, fr, u, ys, r0, r1, proud, seg = 6) {
    const pts = [], C = (r, i) => { const t = i / seg * Math.PI; return [u + Math.cos(t) * r, ys + Math.sin(t) * r]; };
    for (let i = 0; i <= seg; i++) pts.push(C(r1, i));
    for (let i = seg; i >= 0; i--) pts.push(C(r0, i));
    flat(M, fr, pts, -proud);
    for (let i = 0; i < seg; i++) {
      for (const [r, s] of [[r1, 1], [r0, -1]]) {
        const a = C(r, i), b = C(r, i + 1), m = [(a[0] + b[0]) / 2 - u, (a[1] + b[1]) / 2 - ys];
        quad(M, fr.P(a[0], a[1], 0), fr.P(b[0], b[1], 0), fr.P(b[0], b[1], -proud), fr.P(a[0], a[1], -proud), [fr.d[0] * m[0] * s, m[1] * s, fr.d[2] * m[0] * s]);
      }
    }
  }

  // ---------------------------------------------------------------- plan and levels (local = world metres)
  const XW = -12.7, XE = 50.0, ZS = -371.45, ZN = -396.1, ZR = -415.15;   // main block; rear of the central block
  const C0 = 6.45, C1 = 30.1, XM = (C0 + C1) / 2, CL = C1 - C0;           // central block
  const K0 = 2.05, K1 = 34.5, RC = 0.35;                                  // pavilion inner edges; connector set-back
  const PL = 0.42, G1 = 4.62, BT = 5.0;                                   // plinth top, ground-storey top, belt top
  const GW = [1.26, 3.36];                                                // ground-floor windows
  const W2 = [5.2, 8.2], TRN = 7.35;                                      // second-floor windows and transom
  const W3 = [9.9, 12.15];                                                // third floor: sill, springing of the arch
  const CAP = 13.3, BAND = [13.8, 14.5], WA = [15.1, 16.2], CB = 17.35, EC = 18.6;   // central block upper levels
  const WCB = 15.0, EW = 15.85;                                           // wings: cornice base, eave
  const CH = 0.42, GP = 0.04, RD = 0.07;                                 // rustication course, joint, channel depth

  // ---------------------------------------------------------------- windows
  function sashQ(fr, dep) { return (u0, u1, v0, v1) => q2(Wh, fr, u0, u1, v0, v1, dep); }
  // rectangular window: opening, white sash (mullion(s), meeting rail, optional transom), stone sill, brick lintel
  function rwin(fr, holes, u, y0, y1, w, o = {}) {
    const h = { u, w, y0, y1, D: 0.26, revealM: o.revealM }; holes.push(h);
    const q = sashQ(fr, 0.23), a = u - w / 2, b = u + w / 2, t = 0.07;
    q(a, a + t, y0, y1); q(b - t, b, y0, y1); q(a + t, b - t, y0, y0 + t); q(a + t, b - t, y1 - t, y1);
    if (o.lights === 3) for (const k of [-1, 1]) q(u + k * w / 6 - 0.03, u + k * w / 6 + 0.03, y0, y1);
    else q(u - 0.03, u + 0.03, y0, y1);
    const top = o.transom || y1;
    if (o.transom) q(a, b, top - 0.045, top + 0.045);
    if (o.rail !== false) q(a, b, (y0 + top) / 2 - 0.03, (y0 + top) / 2 + 0.03);
    if (o.sill !== false) wb(Ls, fr, a - 0.12, b + 0.12, y0 - 0.13, y0, 0, 0.1, 'ftblr');
    if (o.lintel) wb(Bk, fr, a - 0.12, b + 0.12, y1, y1 + 0.34, 0, 0.035, 'fblr');
    return h;
  }
  // round-arched window with an optional brick archivolt
  function awin(fr, holes, u, y0, ys, w, o = {}) {
    const s = o.seg || 6, h = { u, w, y0, y1: ys, arch: true, seg: s, D: 0.26 }; holes.push(h);
    const q = sashQ(fr, 0.23), a = u - w / 2, b = u + w / 2, t = 0.07;
    q(a, a + t, y0, ys); q(b - t, b, y0, ys); q(a + t, b - t, y0, y0 + t);
    if (o.lights === 3) for (const k of [-1, 1]) q(u + k * w / 6 - 0.03, u + k * w / 6 + 0.03, y0, ys + Math.sqrt(w * w / 4 - w * w / 36) - 0.03);
    else q(u - 0.03, u + 0.03, y0, ys + w / 2 - 0.03);
    q(a, b, ys - 0.04, ys + 0.04);
    q(a, b, (y0 + ys) / 2 - 0.03, (y0 + ys) / 2 + 0.03);
    if (o.sill !== false) wb(Ls, fr, a - 0.12, b + 0.12, y0 - 0.13, y0, 0, 0.1, 'ftblr');
    if (o.ring) archRing(Ba, fr, u, ys, w / 2, w / 2 + o.ring, o.proud || 0.06, s);
    return h;
  }
  // small attic window in a moulded terra cotta surround
  function atwin(fr, holes, u, w) {
    const [y0, y1] = WA, s = 0.16, p = 0.07, a = u - w / 2, b = u + w / 2;
    rwin(fr, holes, u, y0, y1, w, { sill: false, rail: false });
    wb(Tc, fr, a - s, b + s, y0 - s - 0.04, y0, 0, p + 0.03, 'ftblr');
    wb(Tc, fr, a - s, b + s, y1, y1 + s, 0, p, 'ftblr');
    wb(Tc, fr, a - s, a, y0, y1, 0, p, 'flr'); wb(Tc, fr, b, b + s, y0, y1, 0, p, 'flr');
  }

  // ---------------------------------------------------------------- banded rustication (limestone ground storey)
  // Course slabs RD proud of a backing plane, with joints every CH. opens block courses (rectangles, or arches whose
  // outline above the springing is a circle of radius r); solids fill the joints (flat arches over the windows).
  function rustic(fr, u0, u1, y0, y1, opens, solids = []) {
    const n = Math.round((y1 - y0) / CH);
    for (let k = 0; k < n; k++) {
      const ya = y0 + k * CH + (k ? GP : 0), yb = y0 + (k + 1) * CH - (k < n - 1 ? GP : 0);
      const bl = [];
      for (const o of opens) {
        const top = o.arch ? o.ys + o.r : o.y1;
        if (top <= ya + 1e-6 || o.y0 >= yb - 1e-6) continue;
        let hw = o.w / 2;
        if (o.arch && yb > o.ys) hw = ya > o.ys ? Math.sqrt(Math.max(0, o.r * o.r - (ya - o.ys) ** 2)) : o.r;
        bl.push([o.u - hw, o.u + hw, !!o.arch]);
      }
      bl.sort((p, q) => p[0] - q[0]);
      let cur = u0, capL = false;
      const piece = (a, b, cl, cr) => { if (b - a > 0.02) wb(Ls, fr, a, b, ya, yb, -RD, 0, 'f' + (k ? 'b' : '') + (k < n - 1 ? 't' : '') + (cl ? 'l' : '') + (cr ? 'r' : '')); };
      for (const [a, b, arc] of bl) { if (a > cur) piece(cur, Math.min(a, u1), capL, arc); if (b > cur) { cur = b; capL = arc; } }
      if (cur < u1) piece(cur, u1, capL, false);
    }
    for (const s of solids) for (let k = 1; k < n; k++) {
      const yc = y0 + k * CH; if (yc <= s.y0 || yc >= s.y1) continue;
      wb(Ls, fr, s.u0, s.u1, yc - GP, yc + GP, -RD, 0, 'f');
    }
  }
  // ground storey of a face: backing plane, courses, windows with flat-arch heads and keystones, plus extra openings
  function ground(fr, u0, u1, wins, extra = []) {
    const holes = [], opens = [], solids = [];
    for (const { u, w } of wins) {
      const h = rwin(fr, holes, u, GW[0], GW[1], w, { revealM: Ls });
      opens.push(h); solids.push({ u0: u - w / 2 - 0.34, u1: u + w / 2 + 0.34, y0: GW[1], y1: GW[1] + 0.9 });
      wb(Ls, fr, u - 0.19, u + 0.19, GW[1], GW[1] + 0.84, 0, 0.05, 'fblr');
    }
    for (const e of extra) { holes.push(e); opens.push(e); if (e.solid) solids.push(e.solid); }
    wall(Lj, fr, u0, u1, PL, G1, holes, RD, 0);
    rustic(fr, u0, u1, PL, G1, opens, solids);
  }

  // ---------------------------------------------------------------- the end pavilions and connecting bays
  // pavilion / connector front: ground storey, rectangular second-floor windows, round-arched arcade on top
  function wingFace(fr, L, us, w = 1.55, lights = 2) {
    ground(fr, 0, L, us.map(u => ({ u, w: Math.min(1.2, w) })));
    const holes = [];
    for (const u of us) {
      rwin(fr, holes, u, W2[0], W2[1], w, { transom: TRN, lintel: true, lights });
      awin(fr, holes, u, W3[0], W3[1], w, { ring: 0.42, lights });
    }
    wall(Bk, fr, 0, L, G1, WCB, holes);
  }
  const grp = (c, offs) => offs.flatMap(o => o ? [c - o, c + o] : [c]).sort((a, b) => a - b);
  const FOUR = [1.4, 3.9], SIX = [1.6, 4.8, 8.0];
  wingFace(frame(XW, ZS, 0, 1), K0 - XW, grp((K0 - XW) / 2, FOUR));        // west pavilion, south
  wingFace(frame(K0, ZN, 0, -1), K0 - XW, grp((K0 - XW) / 2, FOUR));       // west pavilion, north
  wingFace(frame(XW, ZN, -1, 0), ZS - ZN, grp((ZS - ZN) / 2, SIX));        // west end
  wingFace(frame(K1, ZS, 0, 1), XE - K1, grp((XE - K1) / 2, FOUR));        // east pavilion, south
  wingFace(frame(XE, ZN, 0, -1), XE - K1, grp((XE - K1) / 2, FOUR));       // east pavilion, north
  wingFace(frame(XE, ZS, 1, 0), ZS - ZN, grp((ZS - ZN) / 2, SIX));         // east end
  wingFace(frame(K0, ZS - RC, 0, 1), C0 - K0, [(C0 - K0) / 2], 2.3, 3);    // connectors, south (three-light windows)
  wingFace(frame(C1, ZS - RC, 0, 1), K1 - C1, [(K1 - C1) / 2], 2.3, 3);
  wingFace(frame(C0, ZN + RC, 0, -1), C0 - K0, [(C0 - K0) / 2], 1.4);     // connectors, north
  wingFace(frame(K1, ZN + RC, 0, -1), K1 - C1, [(K1 - C1) / 2], 1.4);
  // the short returns where the connectors are set back (pavilion and central-block sides)
  for (const [px, pz, nx, top] of [[K0, ZS, 1, WCB], [K0, ZN + RC, 1, WCB], [K1, ZS - RC, -1, WCB], [K1, ZN, -1, WCB],
    [C0, ZS - RC, -1, 15.4], [C1, ZS, 1, 15.4]]) {
    const fr = frame(px, pz, nx, 0);
    wall(Ls, fr, 0, RC, PL, G1, []); wall(Bk, fr, 0, RC, G1, top, []);
  }

  // ---------------------------------------------------------------- the central block
  const BAYP = 3.95, PIL = 0.7;                                          // bay pitch, pilaster width (south & north)
  const bayU = [-2, -1, 0, 1, 2].map(k => CL / 2 + k * BAYP);
  const pilU = [-1.5, -0.5, 0.5, 1.5].map(k => CL / 2 + k * BAYP);
  const PIER = CL / 2 - 2.5 * BAYP + PIL / 2;                             // corner pier width (to the first archivolt)
  // pilasters, corner piers, capitals, archivolts and attic strips of a south or north front
  function order(fr, south) {
    for (const pu of pilU) {
      const from = south && Math.abs(pu - CL / 2) < 2 ? 9.86 : BT;   // the two beside the entrance start above it
      wb(Bk, fr, pu - PIL / 2, pu + PIL / 2, from, CAP, 0, 0.1, 'flr');
      wb(Tc, fr, pu - PIL / 2 - 0.09, pu + PIL / 2 + 0.09, CAP, CAP + 0.45, 0, 0.2, 'fblr');
      wb(Bk, fr, pu - 0.3, pu + 0.3, BAND[1], CB, 0, 0.08, 'flr');
    }
    for (const [a, b] of [[-0.12, PIER], [CL - PIER, CL + 0.12]]) {
      wb(Bk, fr, a, b, BT, CAP, 0, 0.12, 'flr');
      wb(Tc, fr, a - 0.06, b + 0.06, CAP, CAP + 0.45, 0, 0.22, 'fblr');
      wb(Bk, fr, a, b, BAND[1], CB, 0, 0.1, 'flr');
    }
    for (const u of bayU) archRing(Ba, fr, u, W3[1], 1.32, BAYP / 2 - PIL / 2 - 0.02, 0.07, 8);
  }
  // south front (Green Street) with the entrance frontispiece
  const PH = 2.85, PD = 0.72, PT = PL + 19 * CH;                          // frontispiece half-width, projection, top
  {
    const fr = frame(C0, ZS, 0, 1), uc = CL / 2;
    const side = [0, 1, 3, 4].map(i => bayU[i]);
    ground(fr, 0, uc - PH, side.slice(0, 2).map(u => ({ u, w: 1.15 })));
    ground(fr, uc + PH, CL, side.slice(2).map(u => ({ u, w: 1.15 })));
    const hl = [], hr = [], hm = [];
    for (const u of side) rwin(fr, u < uc ? hl : hr, u, W2[0], W2[1], 1.9, { transom: TRN });
    for (const u of bayU) awin(fr, u < uc - 2 ? hl : u > uc + 2 ? hr : hm, u, W3[0], W3[1], 1.9, { seg: 8 });
    for (const u of bayU) atwin(fr, u < uc - 2 ? hl : u > uc + 2 ? hr : hm, u, 1.35);
    wall(Bk, fr, 0, uc - PH, G1, CB, hl);
    wall(Bk, fr, uc + PH, CL, G1, CB, hr);
    wall(Bk, fr, uc - PH, uc + PH, PT + 0.9, CB, hm);
    order(fr, true);
    // carved panel over the entrance
    wb(Ls, fr, uc - PH, uc + PH, 9.36, 9.84, 0, 0.07, 'ftblr');
    text(fr, 'COLLEGE OF ENGINEERING', uc, 9.45, 0.3, -0.1);

    // frontispiece: rusticated limestone, round arch with an archivolt and keystone, entablature hood
    const fp = frame(C0 + uc - PH, ZS + PD, 0, 1), ac = PH, AR = 1.6, AYS = 5.1, AR1 = 2.15, TH = 0.84;
    const arch = { u: ac, w: 2 * AR, y0: TH, y1: AYS, arch: true, seg: 10, D: PD + 0.3, noGlass: true, revealM: Ls };
    wall(Lj, fp, 0, 2 * PH, PL, PT, [arch], RD, 0);
    rustic(fp, 0, 2 * PH, PL, PT, [{ u: ac, w: 2 * AR, y0: TH, ys: AYS, r: AR1, arch: true }]);
    for (const [px, pz, nx] of [[C0 + uc - PH, ZS, -1], [C0 + uc + PH, ZS + PD, 1]]) {
      const fs = frame(px, pz, nx, 0);
      wall(Lj, fs, 0, PD, PL, PT, [], RD); rustic(fs, 0, PD, PL, PT, []);
    }
    bx(Ls, XM - PH - 0.1, XM + PH + 0.1, 0, PL, ZS, ZS + PD + 0.1);
    archRing(Ls, fp, ac, AYS, AR, AR1, 0.08, 10);
    for (let i = 1; i < 10; i++) {                                                                  // voussoir joints
      if (i === 5) continue;
      const t = i / 10 * Math.PI, c = Math.cos(t), s = Math.sin(t), e = 0.02;
      const P = (r, o) => fp.P(ac + c * r - s * o, AYS + s * r + c * o, -0.1);
      quad(Lj, P(AR + 0.02, -e), P(AR1 - 0.02, -e), P(AR1 - 0.02, e), P(AR + 0.02, e), fp.n);
    }
    wb(Ls, fp, ac - 0.3, ac + 0.3, AYS + AR - 0.08, AYS + AR1 + 0.32, 0, 0.16, 'fblr');            // keystone
    for (const s of [-1, 1]) wb(Ls, fp, ac + s * (AR + 0.27) - 0.3, ac + s * (AR + 0.27) + 0.3, AYS - 0.3, AYS, 0, 0.12, 'ftblr'); // imposts
    wb(Ls, fp, -0.06, 2 * PH + 0.06, PT, PT + 0.28, -PD, 0.06, 'fblr');                              // architrave
    wb(Ls, fp, -0.02, 2 * PH + 0.02, PT + 0.28, PT + 0.6, -PD, 0.02, 'flr');                         // frieze
    wb(Ls, fp, -0.6, 2 * PH + 0.6, PT + 0.6, PT + 0.9, -PD, 0.34, 'ftblr');                          // cornice hood
    // the doorway: fanlight, transom bar, double doors with glazed upper panels
    const dD = PD + 0.26;
    flat(Gl, fp, holePts(arch), PD + 0.3);
    q2(Ls, fp, ac - AR, ac + AR, 4.5, 4.75, dD);
    for (const s of [-1, 1]) q2(Ls, fp, s < 0 ? ac - AR : ac + 1.25, s < 0 ? ac - 1.25 : ac + AR, TH, 4.5, dD);
    for (const s of [-1, 1]) {
      const a = s < 0 ? ac - 1.25 : ac + 0.02, b = s < 0 ? ac - 0.02 : ac + 1.25;
      q2(Wd, fp, a, b, TH, 4.5, dD);
      q2(Gl, fp, a + 0.16, b - 0.16, 2.45, 4.25, dD - 0.04);
    }
    for (const du of [-0.8, 0, 0.8]) q2(Wd, fp, ac + du - 0.035, ac + du + 0.035, 4.75, AYS + Math.sqrt(AR * AR - du * du) - 0.02, dD);
    // steps between two cheek blocks carrying iron lanterns
    for (let i = 0; i < 4; i++) bx(Ls, XM - 2.2, XM + 2.2, 0, TH - i * 0.21, ZS + PD, ZS + PD + (i + 1) * 0.36);
    for (const s of [-1, 1]) {
      const x0 = XM + s * 2.2, x1 = XM + s * 2.75, xc = (x0 + x1) / 2, zc = ZS + PD + 1.15;
      bx(Ls, Math.min(x0, x1), Math.max(x0, x1), 0, 1.05, ZS + PD, ZS + PD + 1.5);
      Ir.g.push(kit.cyl(0.05, 0.07, 2.9, xc, 1.05, zc, 6));
      bx(Ir, xc - 0.2, xc + 0.2, 3.9, 3.98, zc - 0.2, zc + 0.2);
      bx(Gl, xc - 0.16, xc + 0.16, 3.98, 4.55, zc - 0.16, zc + 0.16); kit.lamp(xc, 4.26, zc, 0.38, 34);
      for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) bx(Ir, xc + a * 0.17 - 0.025, xc + a * 0.17 + 0.025, 3.98, 4.55, zc + b * 0.17 - 0.025, zc + b * 0.17 + 0.025);
      Ir.g.push(new THREE.ConeGeometry(0.3, 0.3, 4).rotateY(Math.PI / 4).translate(xc, 4.7, zc));
      Ir.g.push(kit.cyl(0.02, 0.05, 0.2, xc, 4.85, zc, 4));
    }
    kit.collideBox(XM, ZS + PD / 2, 2 * PH, PD, 0, 9);
    kit.collideBox(XM, ZS + PD + 0.75, 5.6, 1.5, 0, 1.0);
  }
  // north front (Boneyard): a door with a hood, and an iron balcony at the centre window
  {
    const fr = frame(C1, ZR, 0, -1), uc = CL / 2;
    const door = { u: uc, w: 1.7, y0: PL + 0.08, y1: 3.36, D: 0.3, noGlass: true, revealM: Ls, solid: { u0: uc - 1.2, u1: uc + 1.2, y0: 3.36, y1: 4.3 } };
    ground(fr, 0, CL, [0, 1, 3, 4].map(i => ({ u: bayU[i], w: 1.15 })), [door]);
    q2(Wd, fr, uc - 0.85, uc - 0.02, PL + 0.08, 3.36, 0.28); q2(Wd, fr, uc + 0.02, uc + 0.85, PL + 0.08, 3.36, 0.28);
    q2(Gl, fr, uc - 0.7, uc + 0.7, 2.55, 3.22, 0.24);
    for (const s of [-1, 1]) wb(Ls, fr, uc + s * 1.04 - 0.19, uc + s * 1.04 + 0.19, PL + 0.08, 3.36, 0, 0.1, 'flr');
    wb(Ls, fr, uc - 1.35, uc + 1.35, 3.36, 3.62, 0, 0.18, 'ftblr');
    wb(Ls, fr, uc - 1.5, uc + 1.5, 3.62, 3.82, 0, 0.32, 'ftblr');
    bx(Ls, XM - 1.6, XM + 1.6, 0, 0.21, ZR - 1.0, ZR); bx(Ls, XM - 1.4, XM + 1.4, 0, PL, ZR - 0.5, ZR);
    kit.collideBox(XM, ZR - 0.5, 3.2, 1.0, 0, 0.5);
    const holes = [];
    for (const u of bayU) rwin(fr, holes, u, W2[0], W2[1], 1.9, { transom: TRN });
    for (const u of bayU) awin(fr, holes, u, W3[0], W3[1], 1.9, { seg: 8 });
    for (const u of bayU) atwin(fr, holes, u, 1.35);
    wall(Bk, fr, 0, CL, G1, CB, holes);
    order(fr, false);
    // balcony: stone slab on two consoles, iron railing
    wb(Ls, fr, uc - 1.45, uc + 1.45, 4.98, 5.16, 0, 0.78, 'ftblr');
    for (const s of [-1, 1]) wb(Ls, fr, uc + s * 1.1 - 0.13, uc + s * 1.1 + 0.13, 4.5, 4.98, 0, 0.55, 'fblr');
    const rz = ZR - 0.7, x0 = XM - 1.35, x1 = XM + 1.35;
    beam(Ir, [x0, 6.15, rz], [x1, 6.15, rz], 0.06, 0.06);
    beam(Ir, [x0, 5.3, rz], [x1, 5.3, rz], 0.04, 0.04);
    for (const x of [x0, x1]) { beam(Ir, [x, 6.15, rz], [x, 6.15, ZR], 0.06, 0.06); bx(Ir, x - 0.03, x + 0.03, 5.16, 6.15, rz - 0.03, rz + 0.03); }
    for (let i = 1; i < 18; i++) { const x = x0 + i * (x1 - x0) / 18; bx(Ir, x - 0.012, x + 0.012, 5.16, 6.15, rz - 0.012, rz + 0.012); }
  }
  // central block sides: five bays on the exposed rear part, a corner pier at the Boneyard end; above the
  // connecting bays only the attic shows over their roofs
  const SB = 3.48, SP = 2.0, SL = ZN + RC - ZR;
  for (const [fr, us, pier, cap] of [[frame(C1, ZN + RC, 1, 0), [0, 1, 2, 3, 4].map(k => SB * (k + 0.5)), [SL - SP, SL], [SL - SP - 0.06, SL]],
    [frame(C0, ZR, -1, 0), [0, 1, 2, 3, 4].map(k => SP + SB * (k + 0.5)), [0, SP], [0, SP + 0.06]]]) {
    ground(fr, 0, SL, us.map(u => ({ u, w: 1.1 })));
    const holes = [];
    for (const u of us) {
      rwin(fr, holes, u, W2[0], W2[1], 1.45, { transom: TRN });
      awin(fr, holes, u, W3[0], W3[1], 1.45, { ring: 0.36 });
      atwin(fr, holes, u, 1.15);
    }
    wall(Bk, fr, 0, SL, G1, CB, holes);
    wb(Bk, fr, pier[0], pier[1], BT, CAP, 0, 0.12, 'flr');
    wb(Tc, fr, cap[0], cap[1], CAP, CAP + 0.45, 0, 0.22, 'fblr');
    wb(Bk, fr, pier[0], pier[1], BAND[1], CB, 0, 0.1, 'flr');
  }
  wall(Bk, frame(C1, ZS, 1, 0), 0, ZS - ZN - RC, 15.4, CB, []);
  wall(Bk, frame(C0, ZN + RC, -1, 0), 0, ZS - ZN - RC, 15.4, CB, []);

  // ---------------------------------------------------------------- plinth, belt, bands and cornices
  const OUT = [[XW, ZS], [K0, ZS], [K0, ZS - RC], [C0, ZS - RC], [C0, ZS], [C1, ZS], [C1, ZS - RC], [K1, ZS - RC], [K1, ZS],
    [XE, ZS], [XE, ZN], [K1, ZN], [K1, ZN + RC], [C1, ZN + RC], [C1, ZR], [C0, ZR], [C0, ZN + RC], [K0, ZN + RC], [K0, ZN], [XW, ZN]];
  ext(Ls, OUT, 0, PL, 0.1);
  ext(Ls, OUT, PL - 0.02, PL + 0.06, 0.13);
  ext(Ls, OUT, G1 - 0.02, BT, 0.17);
  const CEN = rr(C0, C1, ZR, ZS);
  ext(Tc, CEN, BAND[0], BAND[0] + 0.25, 0.26);
  ext(Tc, CEN, BAND[0] + 0.25, BAND[1], 0.2);
  ext(Tc, CEN, CB, CB + 0.25, 0.2);
  ext(Tc, CEN, CB + 0.25, 17.95, 0.24);
  ext(Tc, CEN, 17.95, EC, 0.95);
  // modillions under the corona
  {
    const o = kit.offset(CEN, 0.24);
    for (let i = 0; i < 4; i++) {
      const a = o[i], b = o[(i + 1) % 4], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const d = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], nrm = [d[1], -d[0]];
      const sgn = (nrm[0] * (a[0] - XM) + nrm[1] * (a[1] - (ZR + ZS) / 2)) > 0 ? 1 : -1;
      const fr = frame(a[0], a[1], nrm[0] * sgn, nrm[1] * sgn);
      const uu = (p) => (p[0] - a[0]) * fr.d[0] + (p[1] - a[1]) * fr.d[2];
      const u0 = Math.min(0, uu(b)), u1 = Math.max(0, uu(b)), n = Math.round((u1 - u0 - 0.8) / 0.72);
      for (let k = 0; k <= n; k++) { const u = u0 + 0.4 + k * (u1 - u0 - 0.8) / n; wb(Tc, fr, u - 0.11, u + 0.11, 17.62, 17.95, 0, 0.62, 'fblr'); }
    }
  }
  for (const r of [rr(XW, K0, ZN, ZS), rr(K1, XE, ZN, ZS)]) {
    ext(Tc, r, WCB, WCB + 0.3, 0.18);
    ext(Tc, r, WCB + 0.3, EW, 0.65);
  }
  for (const [x0, x1] of [[K0, C0], [C1, K1]]) {
    bx(Tc, x0, x1, WCB, WCB + 0.3, ZN + RC - 0.18, ZS - RC + 0.18);
    bx(Tc, x0, x1, WCB + 0.3, EW, ZN + RC - 0.65, ZS - RC + 0.65);
  }

  // ---------------------------------------------------------------- roofs
  // hipped roof over a rectangle from eave height yb; deck > 0 truncates it to a flat deck of that half-width
  function hip(x0, x1, z0, z1, yb, pitch, deck = 0, rolls = true) {
    const t = Math.tan(pitch * Math.PI / 180), run = Math.min(x1 - x0, z1 - z0) / 2 - deck, yt = yb + run * t;
    const E = rr(x0, x1, z0, z1), T = rr(x0 + run, x1 - run, z0 + run, z1 - run);
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4, mx = (E[i][0] + E[j][0]) / 2 - cx, mz = (E[i][1] + E[j][1]) / 2 - cz;
      quad(Sl, [E[i][0], yb, E[i][1]], [E[j][0], yb, E[j][1]], [T[j][0], yt, T[j][1]], [T[i][0], yt, T[i][1]], [mx, Math.abs(mx) + Math.abs(mz), mz]);
      if (rolls) beam(Dk, [E[i][0], yb + 0.05, E[i][1]], [T[i][0], yt + 0.05, T[i][1]], 0.16, 0.12);
    }
    if (deck > 0) {
      quad(Dk, [T[0][0], yt, T[0][1]], [T[1][0], yt, T[1][1]], [T[2][0], yt, T[2][1]], [T[3][0], yt, T[3][1]], [0, 1, 0]);
      for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; beam(Dk, [T[i][0], yt + 0.05, T[i][1]], [T[j][0], yt + 0.05, T[j][1]], 0.18, 0.14); }
    } else if (x1 - x0 < z1 - z0) beam(Dk, [cx, yt + 0.05, T[0][1]], [cx, yt + 0.05, T[2][1]], 0.18, 0.12);
    return yt;
  }
  const CRF = kit.offset(CEN, 0.95);
  const cTop = hip(CRF[0][0], CRF[1][0], CRF[0][1], CRF[2][1], EC, 30, 0.8);
  hip(XW - 0.65, K0 + 0.65, ZN - 0.65, ZS + 0.65, EW, 30);
  hip(K1 - 0.65, XE + 0.65, ZN - 0.65, ZS + 0.65, EW, 30);
  hip(K0, C0, ZN + RC - 0.65, ZS - RC + 0.65, EW, 30, 0, false);
  hip(C1, K1, ZN + RC - 0.65, ZS - RC + 0.65, EW, 30, 0, false);

  // pedimented dormers on the pavilion hips (Boneyard and Green Street ends)
  function dormer(fx, fz, nx, nz, yb) {
    const parts = [], add = (M, g) => parts.push([M, g]);
    add(Sl, new THREE.BoxGeometry(1.9, 3.3, 2.7).translate(0, 0.45, -1.43));                 // slate cheeks
    add(Bk, new THREE.BoxGeometry(2.1, 2.2, 0.16).translate(0, 0.98, -0.08));               // brick front
    for (const s of [-1, 1]) add(Tc, new THREE.BoxGeometry(0.26, 2.2, 0.1).translate(s * 0.92, 0.98, 0.04));
    add(Gl, new THREE.PlaneGeometry(0.95, 1.35).translate(0, 1.0, 0.03));
    add(Wh, new THREE.BoxGeometry(0.06, 1.35, 0.03).translate(0, 1.0, 0.065));
    add(Wh, new THREE.BoxGeometry(0.95, 0.06, 0.03).translate(0, 1.05, 0.065));
    add(Ls, new THREE.BoxGeometry(1.25, 0.1, 0.16).translate(0, 0.28, 0.08));
    add(Tc, new THREE.BoxGeometry(2.45, 0.18, 0.36).translate(0, 2.08, -0.06));             // cornice
    const T = mk(), R = mk();
    tri(T, [-1.1, 2.26, 0.02], [1.1, 2.26, 0.02], [0, 2.92, 0.02], [0, 0, 1]);
    for (const k of [-1, 1]) quad(R, [k * 1.3, 2.2, 0.28], [k * 1.3, 2.2, -2.8], [0, 3.05, -2.8], [0, 3.05, 0.28], [k, 1.5, 0]);
    tri(R, [-1.3, 2.2, -2.8], [1.3, 2.2, -2.8], [0, 3.05, -2.8], [0, 0, -1]);                  // closed back
    for (const k of [-1, 1]) {
      const g = new THREE.BoxGeometry(0.2, 0.16, Math.hypot(1.25, 0.78));
      g.lookAt(new V3(-k * 1.25, 0.78, 0)); g.translate(k * 0.62, 2.62, 0.1); add(Tc, g);
    }
    for (const [M, S] of [[Tc, T], [Sl, R]]) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(S.t, 3)); add(M, g); }
    const m = new THREE.Matrix4().makeBasis(new V3(nz, 0, -nx), new V3(0, 1, 0), new V3(nx, 0, nz)).setPosition(fx, yb, fz);
    m.multiply(new THREE.Matrix4().makeScale(0.85, 0.85, 0.85));
    for (const [M, g] of parts) { g.applyMatrix4(m); if (!g.attributes.normal) g.computeVertexNormals(); M.g.push(g); }
  }
  const tan30 = Math.tan(Math.PI / 6), DSET = 2.7;
  for (const xc of [(XW + K0) / 2, (K1 + XE) / 2]) {
    dormer(xc, ZS + 0.65 - DSET, 0, 1, EW + DSET * tan30);
    dormer(xc, ZN - 0.65 + DSET, 0, -1, EW + DSET * tan30);
  }

  // ---------------------------------------------------------------- chimneys
  function chimney(x, z, w, d, y0, y1) {
    bx(Bk, x - w / 2, x + w / 2, y0, y1, z - d / 2, z + d / 2);
    bx(Bk, x - w / 2 - 0.1, x + w / 2 + 0.1, y1 - 0.75, y1 - 0.5, z - d / 2 - 0.1, z + d / 2 + 0.1);
    bx(Tc, x - w / 2 - 0.16, x + w / 2 + 0.16, y1, y1 + 0.22, z - d / 2 - 0.16, z + d / 2 + 0.16);
    bx(Dk, x - w / 2 + 0.12, x + w / 2 - 0.12, y1 + 0.22, y1 + 0.4, z - d / 2 + 0.12, z + d / 2 - 0.12);
  }
  for (const x of [C0, C1]) chimney(x, -378.2, 1.35, 2.3, 15.2, cTop + 0.6);           // the tall pair at the central block
  for (const x of [(K0 + C0) / 2, (C1 + K1) / 2]) chimney(x, ZN + 2.6, 1.0, 1.4, 15.4, 20.4);
  for (const [x, z] of [[XW + 3.0, -376.2], [XW + 3.0, -391.4], [XE - 3.0, -376.2], [XE - 3.0, -391.4]]) chimney(x, z, 0.85, 0.85, 16.5, 19.7);
  // downpipes at the Boneyard corners of the central block
  for (const x of [C0 - 0.14, C1 + 0.14]) Ir.g.push(kit.cyl(0.07, 0.07, EC - 0.3, x, 0.1, ZR + 2.2, 6));

  // ---------------------------------------------------------------- lettering
  // capitals from a 5-row pixel font as flat strokes just proud of the stone, centred on uc
  function text(fr, str, uc, y0, h, dep) {
    const F = {
      C: ['###', '#..', '#..', '#..', '###'], O: ['###', '#.#', '#.#', '#.#', '###'], L: ['#..', '#..', '#..', '#..', '###'],
      E: ['###', '#..', '##.', '#..', '###'], G: ['###', '#..', '#.#', '#.#', '###'], F: ['###', '#..', '##.', '#..', '#..'],
      N: ['#..#', '##.#', '#.##', '#..#', '#..#'], I: ['###', '.#.', '.#.', '.#.', '###'], R: ['##.', '#.#', '##.', '#.#', '#.#'],
    };
    const py = h / 5, px = py * 0.9;
    let wpx = -1; for (const ch of str) wpx += (ch === ' ' ? 2 : F[ch][0].length) + 1;
    let u = uc - wpx * px / 2;
    for (const ch of str) {
      if (ch === ' ') { u += 3 * px; continue; }
      const g = F[ch], gw = g[0].length;
      for (let r = 0; r < 5; r++) for (let c = 0; c < gw; c++) {
        if (g[r][c] !== '#') continue;
        let e = c; while (e + 1 < gw && g[r][e + 1] === '#') e++;
        q2(Lt, fr, u + c * px, u + (e + 1) * px, y0 + h - (r + 1) * py, y0 + h - r * py, dep);
        c = e;
      }
      u += (gw + 1) * px;
    }
  }

  // ---------------------------------------------------------------- collision
  const foot = kit.footprint(meta.osm[0]);
  kit.collidePoly(foot ? foot.outer : OUT, EC);

  // ---------------------------------------------------------------- materials and meshes
  const fin = (map) => {
    const out = [];
    for (const [hex, M] of map) {
      if (M.t.length) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(M.t, 3)); M.g.push(g); }
      for (const g of M.g) {
        const h = g.index ? g.toNonIndexed() : g;
        if (!h.attributes.normal) h.computeVertexNormals();
        out.push(kit.tint(h, hex));
      }
    }
    return out;
  };
  const brick = kit.material({ color: '#ffffff', kind: 0, top: '#f1ece6', y0: 4, y1: 19, vertexColors: true });
  const stone = kit.material({ color: '#ffffff', kind: 2, vertexColors: true });
  const glass = kit.material({ color: '#ffffff', kind: 4, vertexColors: true });
  const roof = kit.material({ color: '#ffffff', kind: 6, vertexColors: true, rough: 0.7 });
  const group = new THREE.Group();
  group.add(kit.merge(fin(maps.bk), brick), kit.merge(fin(maps.st), stone), kit.merge(fin(maps.gl), glass), kit.merge(fin(maps.rf), roof));
  return { object: group };
}
