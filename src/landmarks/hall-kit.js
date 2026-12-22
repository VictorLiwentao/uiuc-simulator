// Shared helpers for the residence-hall and athletics landmark modules (ikenberry.js, six-pack.js, lar-allen.js,
// far-par.js, athletics.js, campus-south.js). Not a landmark itself: it is never listed in index.js MODULES.
// Everything is built in world coordinates (x east, z south, metres) into five vertex-tinted buckets that each module
// merges into one mesh apiece: brick (BR), trim stone/concrete (TR), glass (GL), metal (MT) and roofing (RF).
import { corners } from '../nums.js';
import { drawDoor, noteDoorway } from './door-kit.js';
export function makeHall(kit) {
  const { THREE } = kit;
  const V3 = THREE.Vector3, V2 = THREE.Vector2;
  const mk = (col) => ({ g: [], t: {}, col });
  const BR = mk('#7a3e30'), TR = mk('#d2c6ae'), GL = mk('#1d262b'), MT = mk('#c4c7c8'), RF = mk('#5b5d5f');
  const add = (M, g, c) => { kit.tint(g, c || M.col); M.g.push(g); return g; };
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const crs = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  function tri(M, c, a, b, d, hint) {
    const T = M.t[c] || (M.t[c] = corners());
    if (hint && dot(crs(sub(b, a), sub(d, a)), hint) < 0) T.tri(a, d, b); else T.tri(a, b, d);
  }
  const quad = (M, c, a, b, d, e, hint) => { tri(M, c, a, b, d, hint); tri(M, c, a, d, e, hint); };
  // a thin part seen from both sides (an overhanging roof, a canopy, a solar panel): the face, and its back t metres behind it
  const sheet = (M, c, a, b, d, e, hint, t = 0.03, cb = c) => {
    const n = crs(sub(b, a), sub(d, a)), k = t / (Math.hypot(...n) || 1) * (dot(n, hint) < 0 ? 1 : -1), off = (q) => [q[0] + n[0] * k, q[1] + n[1] * k, q[2] + n[2] * k];
    quad(M, c, a, b, d, e, hint); quad(M, cb, off(a), off(b), off(d), off(e), [-hint[0], -hint[1], -hint[2]]);
  };
  const bx = (M, c, x0, x1, y0, y1, z0, z1) => add(M, kit.box(x1 - x0, y1 - y0, z1 - z0, (x0 + x1) / 2, y0, (z0 + z1) / 2), c);
  const cyl = (M, c, r0, r1, h, x, y, z, seg = 10) => add(M, kit.cyl(r0, r1, h, x, y, z, seg), c);
  const ext = (M, c, ring, y0, y1, holes = []) => add(M, kit.extrude(ring, y0, y1, holes), c);
  function beam(M, c, p, q, a, b, up = [0, 1, 0]) {
    const P = new V3(...p), Q = new V3(...q), L = P.distanceTo(Q);
    const g = new THREE.BoxGeometry(a, b, L);
    g.applyMatrix4(new THREE.Matrix4().lookAt(P, Q, new V3(...up)));
    g.translate((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2); return add(M, g, c);
  }
  const hpave = (M, c, x0, x1, z0, z1, y) => quad(M, c, [x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1], [0, 1, 0]);
  const rr = (x0, x1, z0, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];

  // A facade plane: origin (px,pz) is its left end seen from outside, (nx,nz) the outward normal, u runs along it.
  // Depth 'dep' is measured inward from the face; negative = in front of it.
  function frame(px, pz, nx, nz) {
    const dx = nz, dz = -nx;
    const m = new THREE.Matrix4().makeBasis(new V3(dx, 0, dz), new V3(0, 1, 0), new V3(nx, 0, nz)).setPosition(px, 0, pz);
    return { m, n: [nx, 0, nz], d: [dx, 0, dz], px, pz, P: (u, y, dep = 0) => [px + dx * u - nx * dep, y, pz + dz * u - nz * dep] };
  }
  // the outward frames of an axis-aligned rectangle: S, E, N, W as [frame, length]
  const rectFrames = (x0, x1, z0, z1) => ({ S: [frame(x0, z1, 0, 1), x1 - x0], E: [frame(x1, z1, 1, 0), z1 - z0], N: [frame(x1, z0, 0, -1), x1 - x0], W: [frame(x0, z0, -1, 0), z1 - z0] });
  // the outward frames of every edge of a polygon ring [[x,z]...]: [{F, L, a, b}]
  function ringFrames(ring) {
    let A = 0; for (let i = 0; i < ring.length; i++) { const a = ring[i], b = ring[(i + 1) % ring.length]; A += a[0] * b[1] - b[0] * a[1]; }
    const out = [];
    for (let i = 0; i < ring.length; i++) {
      const a = ring[i], b = ring[(i + 1) % ring.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 0.05) continue;
      const tx = (b[0] - a[0]) / L, tz = (b[1] - a[1]) / L;
      // outward normal: for A > 0 (x east, z south) the outside is on the left of travel (tz, -tx)
      const nx = A > 0 ? tz : -tz, nz = A > 0 ? -tx : tx;
      const dx = nz, dz = -nx, fwd = dx * tx + dz * tz > 0;
      const o = fwd ? a : b;
      out.push({ F: frame(o[0], o[1], nx, nz), L, a, b, i });
    }
    return out;
  }
  function fbx(M, c, F, u0, u1, y0, y1, d0, d1) {
    const g = new THREE.BoxGeometry(u1 - u0, y1 - y0, d1 - d0);
    g.translate((u0 + u1) / 2, (y0 + y1) / 2, -(d0 + d1) / 2); g.applyMatrix4(F.m); return add(M, g, c);
  }
  const fcyl = (M, c, F, u, dep, r, y0, y1, seg = 10) => { const p = F.P(u, 0, dep); return cyl(M, c, r, r, y1 - y0, p[0], y0, p[2], seg); };
  const fq = (M, c, F, u0, u1, y0, y1, dep) => quad(M, c, F.P(u0, y0, dep), F.P(u1, y0, dep), F.P(u1, y1, dep), F.P(u0, y1, dep), F.n);
  // the same wall seen from behind: a face at depth dep that looks inwards (a parapet's or coping's roof side)
  const bq = (M, c, F, u0, u1, y0, y1, dep) => quad(M, c, F.P(u0, y0, dep), F.P(u1, y0, dep), F.P(u1, y1, dep), F.P(u0, y1, dep), [-F.n[0], 0, -F.n[2]]);
  const hq = (M, c, F, u0, u1, y, d0, d1, dir) => quad(M, c, F.P(u0, y, d0), F.P(u1, y, d0), F.P(u1, y, d1), F.P(u0, y, d1), [0, dir, 0]);
  const sq = (M, c, F, u, y0, y1, d0, d1, s) => quad(M, c, F.P(u, y0, d0), F.P(u, y1, d0), F.P(u, y1, d1), F.P(u, y0, d1), [F.d[0] * s, 0, F.d[2] * s]);
  // a proud slab in front of the face (front at d0 < 0 .. back at d1): front, top, bottom and both ends. One that reaches
  // in behind the face (d1 > 0: a coping on top of its wall, seen from the roof), or stands clear of it, gets a back too
  function slab(M, c, F, u0, u1, y0, y1, d0, d1 = 0, back = Math.abs(d1) > 0.02) {
    fq(M, c, F, u0, u1, y0, y1, d0); hq(M, c, F, u0, u1, y1, d0, d1, 1); hq(M, c, F, u0, u1, y0, d0, d1, -1); sq(M, c, F, u0, y0, y1, d0, d1, -1); sq(M, c, F, u1, y0, y1, d0, d1, 1);
    if (back) bq(M, c, F, u0, u1, y0, y1, d1);
  }
  const cope = (M, c, F, u0, u1, y0, y1, d0, d1) => slab(M, c, F, u0, u1, y0, y1, d0, d1, true);

  // A wall plane with real openings. holes: [{u0,u1,y0,y1, D (reveal depth), g (glass colour or null), rc (reveal colour)}]
  function wall(M, c, F, u0, u1, y0, y1, dep = 0, holes = []) {
    if (u1 - u0 < 0.01 || y1 - y0 < 0.01) return;
    if (!holes.length) { fq(M, c, F, u0, u1, y0, y1, dep); return; }
    // (an opening that starts at the wall's foot is a notch in its outline, one from foot to top parts the wall: as holes
    // they left a hairline of wall across every door where the brick stands on a stone base)
    const E = 0.002, within = (h, a) => a.some((f) => f !== h && h.u0 > f.u0 - 0.01 && h.u1 < f.u1 + 0.01 && h.y1 < f.y1 + 0.01);   // (a door in a glass zone)
    const foot = holes.filter((h) => h.y0 < y0 + E && h.u1 > u0 && h.u0 < u1).sort((a, b) => a.u0 - b.u0 || b.u1 - a.u1).filter((h, i, a) => !within(h, a.slice(0, i)));
    const full = foot.filter((h) => h.y1 > y1 - E);
    let a = u0;
    for (const b of [...full, null]) {
      const e = b ? Math.min(b.u0, u1) : u1;
      if (e - a > 0.002) {
        const inn = (h) => h.u0 >= a - 0.001 && h.u1 <= e + 0.001, nt = foot.filter((h) => !full.includes(h) && inn(h));
        const sh = new THREE.Shape([new V2(a, y0), ...nt.flatMap((h) => [new V2(h.u0, y0), new V2(h.u0, h.y1), new V2(h.u1, h.y1), new V2(h.u1, y0)]), new V2(e, y0), new V2(e, y1), new V2(a, y1)]);
        for (const h of holes) if (!foot.includes(h) && !within(h, foot) && inn(h)) sh.holes.push(new THREE.Path([new V2(h.u0, Math.max(h.y0, y0 + E)), new V2(h.u1, Math.max(h.y0, y0 + E)), new V2(h.u1, h.y1), new V2(h.u0, h.y1)]));
        const g = new THREE.ShapeGeometry(sh); g.translate(0, 0, -dep); g.applyMatrix4(F.m); add(M, g, c);
      }
      if (b) a = Math.max(a, b.u1);
    }
    for (const h of holes) {
      const D = h.D ?? 0.22, rc = h.rc || c, RM = h.rM || M;
      const p = [[h.u0, h.y0], [h.u1, h.y0], [h.u1, h.y1], [h.u0, h.y1]], cu = (h.u0 + h.u1) / 2, cy = (h.y0 + h.y1) / 2;
      for (let i = 0; i < 4; i++) {
        if (h.skip && h.skip.includes(i)) continue;      // 0 bottom, 1 right, 2 top, 3 left (edges cut by a zone joint)
        const a = p[i], b = p[(i + 1) % 4], mu = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
        quad(RM, rc, F.P(a[0], a[1], dep), F.P(b[0], b[1], dep), F.P(b[0], b[1], dep + D), F.P(a[0], a[1], dep + D), [F.d[0] * (cu - mu), cy - my, F.d[2] * (cu - mu)]);
      }
      if (h.g !== null) fq(GL, h.g || '#1d262b', F, h.u0, h.u1, h.y0, h.y1, dep + D);
    }
  }
  // a window's frame inside an opening at depth dep: border t, mullions at u positions, transoms at y positions
  function sash(M, c, F, h, dep, t = 0.07, mull = [], tr = [], mw = 0.06) {
    const q = (a, b, y0, y1) => fq(M, c, F, a, b, y0, y1, dep);
    q(h.u0, h.u0 + t, h.y0, h.y1); q(h.u1 - t, h.u1, h.y0, h.y1); q(h.u0 + t, h.u1 - t, h.y0, h.y0 + t); q(h.u0 + t, h.u1 - t, h.y1 - t, h.y1);
    for (const um of mull) q(um - mw / 2, um + mw / 2, h.y0 + t, h.y1 - t);
    for (const yt of tr) q(h.u0 + t, h.u1 - t, yt - mw / 2, yt + mw / 2);
  }
  // a doorway: the shared door set (door-kit.js: frame, leaves, handles) in an opening w x h round u, its glass at depth
  // dep. o: door-kit's own options, and the paints: frame, door (the leaves; the frame's when left out), pull, glass
  // (noteDoor alone: for a door drawn some other way; place: the { toW, dirW } of a module that draws in a turned frame)
  function noteDoor(F, u, y0) { const p = F.P(u, 0), q = K.place; noteDoorway(...(q ? q.toW(p[0], p[2]) : [p[0], p[2]]), ...(q ? q.dirW(F.n[0], F.n[2]) : [F.n[0], F.n[2]]), y0); }
  function door(F, u, dep, o = {}) {
    noteDoor(F, u, o.y0);
    const fr = o.frame || '#4b4f52', P = { frame: [MT, fr], leaf: [MT, o.door || fr], pull: [MT, o.pullC || '#c6cacc'] };
    drawDoor(o, u, dep, (role, ...r) => { if (r[4] === r[5]) fq(...(P[role] || [GL, o.glass || '#1d262b']), F, ...r.slice(0, 5)); else slab(...P[role], F, ...r); });
  }
  // a hipped roof over an axis-aligned rectangle (eaves at y, ridge rise 'rise', overhang 'ov'), with fascia and soffit
  function hip(M, c, x0, x1, z0, z1, y, rise, ov = 0.45, fasc = '#e9e7e1', soffit = '#dcd8cf') {
    const X0 = x0 - ov, X1 = x1 + ov, Z0 = z0 - ov, Z1 = z1 + ov, W = X1 - X0, D = Z1 - Z0, yt = y + rise;
    const alongX = W >= D, hw = Math.min(W, D) / 2;
    let r0, r1;
    if (alongX) { r0 = [X0 + hw, yt, (Z0 + Z1) / 2]; r1 = [X1 - hw, yt, (Z0 + Z1) / 2]; }
    else { r0 = [(X0 + X1) / 2, yt, Z0 + hw]; r1 = [(X0 + X1) / 2, yt, Z1 - hw]; }
    const a = [X0, y, Z0], b = [X1, y, Z0], cc = [X1, y, Z1], d = [X0, y, Z1];
    if (alongX) {
      quad(M, c, d, cc, r1, r0, [0, 1, 1]); quad(M, c, b, a, r0, r1, [0, 1, -1]);
      tri(M, c, a, d, r0, [-1, 1, 0]); tri(M, c, cc, b, r1, [1, 1, 0]);
    } else {
      quad(M, c, a, d, r1, r0, [-1, 1, 0]); quad(M, c, cc, b, r0, r1, [1, 1, 0]);
      tri(M, c, b, a, r0, [0, 1, -1]); tri(M, c, d, cc, r1, [0, 1, 1]);
    }
    // fascia band and soffit
    for (const [p, q, n] of [[a, b, [0, 0, -1]], [b, cc, [1, 0, 0]], [cc, d, [0, 0, 1]], [d, a, [-1, 0, 0]]]) quad(TR, fasc, [p[0], y - 0.22, p[2]], [q[0], y - 0.22, q[2]], [q[0], y + 0.02, q[2]], [p[0], y + 0.02, p[2]], n);
    quad(TR, soffit, [X0, y - 0.22, Z0], [X1, y - 0.22, Z0], [X1, y - 0.22, Z1], [X0, y - 0.22, Z1], [0, -1, 0]);
    return { ridge: [r0, r1], yt };
  }
  // a gable roof over an axis-aligned rectangle, ridge along x (alongX) or z, eaves at y, slope 'pitch' (rise/run);
  // the gable ends get brick (or 'endCol') triangles with a stone coping on the rakes (parapet gables);
  // the eaves get a flat soffit
  function gable(x0, x1, z0, z1, y, pitch, alongX, roofCol, endCol, copeCol = '#d3c9b4', ov = 0.35, endM = BR, sofCol = '#cfc9bc') {
    const hw = (alongX ? z1 - z0 : x1 - x0) / 2, rise = pitch * hw, yt = y + rise;
    if (alongX) {
      const zm = (z0 + z1) / 2;
      quad(RF, roofCol, [x0, y - ov * pitch, z0 - ov], [x1, y - ov * pitch, z0 - ov], [x1, yt, zm], [x0, yt, zm], [0, 1, -1 / pitch]);
      quad(RF, roofCol, [x1, y - ov * pitch, z1 + ov], [x0, y - ov * pitch, z1 + ov], [x0, yt, zm], [x1, yt, zm], [0, 1, 1 / pitch]);
      for (const [a, b] of [[z0 - ov, z0 + 0.02], [z1 - 0.02, z1 + ov]]) quad(TR, sofCol, [x0, y - ov * pitch, a], [x1, y - ov * pitch, a], [x1, y - ov * pitch, b], [x0, y - ov * pitch, b], [0, -1, 0]);
      for (const [x, s] of [[x0, -1], [x1, 1]]) {
        tri(endM, endCol, [x, y, z0], [x, y, z1], [x, yt, zm], [s, 0, 0]);
        beam(TR, copeCol, [x, y - 0.1, z0 - 0.15], [x, yt + 0.15, zm], 0.5, 0.3, [s, 0, 0]); beam(TR, copeCol, [x, y - 0.1, z1 + 0.15], [x, yt + 0.15, zm], 0.5, 0.3, [s, 0, 0]);
      }
    } else {
      const xm = (x0 + x1) / 2;
      quad(RF, roofCol, [x0 - ov, y - ov * pitch, z0], [x0 - ov, y - ov * pitch, z1], [xm, yt, z1], [xm, yt, z0], [-1 / pitch, 1, 0]);
      quad(RF, roofCol, [x1 + ov, y - ov * pitch, z1], [x1 + ov, y - ov * pitch, z0], [xm, yt, z0], [xm, yt, z1], [1 / pitch, 1, 0]);
      for (const [a, b] of [[x0 - ov, x0 + 0.02], [x1 - 0.02, x1 + ov]]) quad(TR, sofCol, [a, y - ov * pitch, z0], [b, y - ov * pitch, z0], [b, y - ov * pitch, z1], [a, y - ov * pitch, z1], [0, -1, 0]);
      for (const [z, s] of [[z0, -1], [z1, 1]]) {
        tri(endM, endCol, [x0, y, z], [x1, y, z], [xm, yt, z], [0, 0, s]);
        beam(TR, copeCol, [x0 - 0.15, y - 0.1, z], [xm, yt + 0.15, z], 0.5, 0.3, [0, 0, s]); beam(TR, copeCol, [x1 + 0.15, y - 0.1, z], [xm, yt + 0.15, z], 0.5, 0.3, [0, 0, s]);
      }
    }
    return yt;
  }
  // flat roof inside a ring: membrane just under the top, a coping ring 'h' high projecting 'out'
  function flatRoof(ring, y, roofCol = '#77777a', copeCol = '#d2c6ae', h = 0.35, out = 0.08, inn = 0.35, CM = TR) {
    ext(RF, roofCol, kit.offset(ring, -0.1), y - 0.4, y + 0.05);
    ext(CM, copeCol, kit.offset(ring, out), y, y + h, [kit.offset(ring, -inn)]);
  }
  // rooftop clutter: a boxy unit with a lid, exhaust fans
  function rtu(x, z, w, d, y, h = 1.4, c = '#b9bcbc') { bx(MT, c, x - w / 2, x + w / 2, y, y + h, z - d / 2, z + d / 2); bx(MT, '#8d9192', x - w / 2 - 0.05, x + w / 2 + 0.05, y + h, y + h + 0.08, z - d / 2 - 0.05, z + d / 2 + 0.05); }
  // an outdoor sign: two posts and a panel with a plain light band (lettering is not modelled), faces along +n
  function sign(F, u, dep, w = 2.6, h = 0.9, col = '#13294b', band = '#e84a27') {
    fbx(MT, '#2a2c2e', F, u - w / 2 + 0.1, u - w / 2 + 0.18, 0, h + 0.45, dep - 0.04, dep + 0.04);
    fbx(MT, '#2a2c2e', F, u + w / 2 - 0.18, u + w / 2 - 0.1, 0, h + 0.45, dep - 0.04, dep + 0.04);
    fbx(MT, col, F, u - w / 2, u + w / 2, 0.45, h + 0.45, dep - 0.08, dep + 0.08);
    fbx(MT, band, F, u - w / 2, u + w / 2, h + 0.38, h + 0.45, dep - 0.09, dep + 0.09);
    fbx(MT, '#e8e6df', F, u - w / 2 + 0.2, u + w / 2 - 0.2, 0.7, 0.82, dep - 0.09, dep - 0.08);
    fbx(MT, '#e8e6df', F, u - w / 2 + 0.2, u - w / 2 + 0.2 + (w - 0.4) * 0.7, 0.92, 1.0, dep - 0.09, dep - 0.08);
  }
  // letters: plain block capitals made of strokes on a 5x7 grid (good enough to read at street distance)
  const GLY = {
    A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'], B: ['11110', '10001', '11110', '10001', '10001', '10001', '11110'],
    C: ['01111', '10000', '10000', '10000', '10000', '10000', '01111'], D: ['11110', '10001', '10001', '10001', '10001', '10001', '11110'],
    E: ['11111', '10000', '11110', '10000', '10000', '10000', '11111'], F: ['11111', '10000', '11110', '10000', '10000', '10000', '10000'],
    G: ['01111', '10000', '10000', '10011', '10001', '10001', '01111'], H: ['10001', '10001', '11111', '10001', '10001', '10001', '10001'],
    I: ['111', '010', '010', '010', '010', '010', '111'], J: ['00111', '00010', '00010', '00010', '10010', '10010', '01100'],
    K: ['10001', '10010', '11100', '10010', '10001', '10001', '10001'], L: ['10000', '10000', '10000', '10000', '10000', '10000', '11111'],
    M: ['10001', '11011', '10101', '10001', '10001', '10001', '10001'], N: ['10001', '11001', '10101', '10011', '10001', '10001', '10001'],
    O: ['01110', '10001', '10001', '10001', '10001', '10001', '01110'], P: ['11110', '10001', '10001', '11110', '10000', '10000', '10000'],
    Q: ['01110', '10001', '10001', '10001', '10101', '10010', '01101'], R: ['11110', '10001', '10001', '11110', '10010', '10001', '10001'],
    S: ['01111', '10000', '10000', '01110', '00001', '00001', '11110'], T: ['11111', '00100', '00100', '00100', '00100', '00100', '00100'],
    U: ['10001', '10001', '10001', '10001', '10001', '10001', '01110'], V: ['10001', '10001', '10001', '10001', '01010', '01010', '00100'],
    W: ['10001', '10001', '10001', '10101', '10101', '11011', '10001'], X: ['10001', '01010', '00100', '00100', '01010', '10001', '10001'],
    Y: ['10001', '01010', '00100', '00100', '00100', '00100', '00100'], Z: ['11111', '00010', '00100', '01000', '10000', '10000', '11111'],
    '&': ['01100', '10010', '01100', '10101', '10010', '10010', '01101'], '-': ['000', '000', '000', '111', '000', '000', '000'], ' ': ['00', '00', '00', '00', '00', '00', '00'],
    '.': ['0', '0', '0', '0', '0', '0', '1'], "'": ['1', '1', '0', '0', '0', '0', '0'],
  };
  // raised letters on facade F centred at u, baseline y, cap height ch, standing 'th' proud of depth dep
  function letters(M, c, F, text, u, y, ch, dep = 0, th = 0.04) {
    const s = ch / 7, gap = s * 1.1;
    const glyphs = [...text.toUpperCase()].map(k => GLY[k] || GLY[' ']);
    const width = glyphs.reduce((w, g) => w + g[0].length * s + gap, -gap);
    let x = u - width / 2;
    for (const g of glyphs) {
      for (let r = 0; r < 7; r++) {
        const row = g[r]; let k = 0;
        while (k < row.length) {
          if (row[k] === '1') { let e = k; while (e + 1 < row.length && row[e + 1] === '1') e++; fbx(M, c, F, x + k * s, x + (e + 1) * s, y + (6 - r) * s, y + (7 - r) * s, dep - th, dep); k = e + 1; } else k++;
        }
      }
      x += g[0].length * s + gap;
    }
    return width;
  }

  const HC = { stone: '#c9b693', frame: '#ecebe6', mull: '#c9cdcf', glass: '#1d262b', glassT: '#24343f', roof: '#a9aaa7', door: '#2c3034', conc: '#c3bdb2', white: '#eeeeea', whiteS: '#d6d6d2' };
  const mkRnd = (s) => () => ((s = (s * 16807) % 2147483647) / 2147483647);
  // ---------------------------------------------------------------- a brick hall from its outline (punched windows)
  // ring: OSM outline; o: { floors: [y of each floor], top (parapet), stoneTop (y where the buff top storey starts, or
  // null), base (buff base height), brick colour, bands (stone band at each floor sill), glass: [[x0,x1,z0,z1,y0,y1]],
  // doors: [[x,z]], piers (buff corner piers) }
  function hall(ring, o) {
    const C = { ...HC, ...(o.C || {}) }, rnd = mkRnd(o.seed || 7);
    const fl = o.floors, top = o.top, nF = fl.length, edges = ringFrames(ring);
    let A = 0; for (let i = 0; i < ring.length; i++) { const a = ring[i], b = ring[(i + 1) % ring.length]; A += a[0] * b[1] - b[0] * a[1]; }
    const convexAt = (i) => {   // is the corner at ring[i] convex (outside angle > 180)?
      const p = ring[(i - 1 + ring.length) % ring.length], c = ring[i], q = ring[(i + 1) % ring.length];
      const cr = (c[0] - p[0]) * (q[1] - c[1]) - (c[1] - p[1]) * (q[0] - c[0]); return A > 0 ? cr > 0 : cr < 0;
    };
    const wTop = (f) => (f + 1 < nF ? fl[f + 1] : top - 0.9);
    const ZP = -0.22, inZone = (g, d) => g.y0 < 2.4 && g.y1 > 3.2 && d - 1.6 > g.u0 - 0.01 && d + 1.6 < g.u1 + 0.01;   // a glass zone's face, and a door that stands in it
    for (const e of edges) {
      const { F, L } = e;
      // glass zones: the part of this edge inside each glass box
      const gz = [];
      for (const g of o.glass || []) {
        const [x0, x1, z0, z1, gy0, gy1] = g; let t0 = 0, t1 = 1;
        const P0 = F.P(0, 0), P1 = F.P(L, 0), dx = P1[0] - P0[0], dz = P1[2] - P0[2];
        for (const [p, d, lo, hi] of [[P0[0], dx, x0, x1], [P0[2], dz, z0, z1]]) {
          if (Math.abs(d) < 1e-6) { if (p < lo || p > hi) { t0 = 1; t1 = 0; } }
          else { let a = (lo - p) / d, b = (hi - p) / d; if (a > b) [a, b] = [b, a]; t0 = Math.max(t0, a); t1 = Math.min(t1, b); }
        }
        if (t1 - t0 > 0.02 && (t1 - t0) * L > 0.8) gz.push({ u0: t0 * L, u1: t1 * L, y0: gy0, y1: gy1 });
      }
      // door on this edge?
      const doors = [];
      for (const [x, z] of o.doors || []) {
        const P0 = F.P(0, 0), dx = F.d[0], dz = F.d[2], u = (x - P0[0]) * dx + (z - P0[2]) * dz, off = Math.abs((x - P0[0]) * F.n[0] + (z - P0[2]) * F.n[2]);
        if (u > 1.6 && u < L - 1.6 && off < 1.5) doors.push(u);
      }
      // windows: bays of ~3.3 m on the solid parts
      const solid = []; let cur = 0;
      for (const g of gz.sort((a, b) => a.u0 - b.u0)) { if (g.u0 > cur) solid.push([cur, g.u0]); cur = Math.max(cur, g.u1); }
      if (cur < L) solid.push([cur, L]);
      const wins = [];
      for (const [s0, s1] of solid) {
        const len = s1 - s0, n = Math.floor((len - 1.2) / (o.bay || 3.3));
        if (n < 1) continue;
        const st = (len - 0.4) / n;
        for (let k = 0; k < n; k++) { const u = s0 + 0.2 + st * (k + 0.5); if (doors.every(d => Math.abs(d - u) > 2.4)) { const w = Math.min(st - 0.5, (o.pairEvery && k % o.pairEvery === o.pairEvery - 1) ? (o.ww || 1.3) * 1.9 : (o.ww || 1.3)); wins.push({ u, w, wg: Math.min(st - 0.4, w * (o.gw ?? 1.25), ...doors.map(d => 2 * (Math.abs(d - u) - 1.8))) }); } }
      }
      const holesFor = (y0, y1) => {
        const hs = [];
        for (let f = 0; f < nF; f++) {
          const isG = f === 0, wy0 = isG ? fl[0] + (o.gSill ?? 0.75) : fl[f] + (o.sill ?? 0.85), wy1 = isG ? wTop(0) - 0.55 : wTop(f) - (o.head ?? 0.5);
          if (wy0 < y0 - 1e-6 || wy1 > y1 + 1e-6) continue;
          for (const w of wins) hs.push({ u0: w.u - (isG ? w.wg : w.w) / 2, u1: w.u + (isG ? w.wg : w.w) / 2, y0: wy0, y1: wy1, D: 0.2, rc: o.rc || C.stone, rM: TR, g: C.glass });
        }
        // doors and glass zones may cross the zone joints: clip them and leave out the cut reveal edges
        const cut = (h) => { if (h.y0 >= y1 || h.y1 <= y0) return; const s = []; if (h.y0 < y0) s.push(0); if (h.y1 > y1) s.push(2); hs.push({ ...h, y0: Math.max(h.y0, y0), y1: Math.min(h.y1, y1), skip: s }); };
        for (const d of doors) cut({ u0: d - 1.6, u1: d + 1.6, y0: 0, y1: 3.0, D: 0.35, rc: C.stone, rM: TR, g: null });
        for (const g of gz) cut({ u0: g.u0, u1: g.u1, y0: g.y0, y1: g.y1, D: 0.02, g: null, glassZ: true });
        return hs;
      };
      // three horizontal zones with joints where no window crosses: base (stone), body (brick), top storey (stone or brick)
      const yb = o.base, yst = o.stoneTop ?? top;
      const zones = [[0, yb, C.stone, TR], [yb, yst, o.brick, BR], [yst, top, C.stone, TR]].filter(z => z[1] - z[0] > 0.01);
      for (const [y0, y1, c, M] of zones) {
        const hs = holesFor(y0, y1);
        wall(M, c, F, 0, L, y0, y1, 0, hs.map(h => h.glassZ ? { ...h, rc: c, rM: M } : h));
        for (const h of hs) {
          if (h.glassZ || h.g === null) continue;
          if (o.muntins) {
            const w = h.u1 - h.u0, ht = h.y1 - h.y0, nc = w > 2 ? 6 : 3, ms = [], ts = [];
            for (let k = 1; k < nc; k++) ms.push(h.u0 + w * k / nc);
            for (const t of [0.25, 0.5, 0.75]) ts.push(h.y0 + ht * t);
            sash(MT, C.frame, F, h, h.D - 0.03, 0.08, ms, ts, 0.035);
            fq(MT, C.frame, F, h.u0, h.u1, h.y0 + ht * 0.5 - 0.05, h.y0 + ht * 0.5 + 0.05, h.D - 0.05);
          } else sash(MT, C.frame, F, h, h.D - 0.03, 0.075, h.u1 - h.u0 > 2 ? [(h.u0 + h.u1) / 2] : [], [h.y0 + (h.y1 - h.y0) * 0.42]);
          if (o.surround) { const [sc, sd, sw] = o.surround; slab(MT, sc, F, h.u0 - sw, h.u1 + sw, h.y1, h.y1 + sw, -sd, 0); slab(MT, sc, F, h.u0 - sw, h.u0, h.y0 - 0.13, h.y1, -sd, 0); slab(MT, sc, F, h.u1, h.u1 + sw, h.y0 - 0.13, h.y1, -sd, 0); }
          if (o.ac && h.y0 > 2 && rnd() < o.ac) { const ua = (h.u0 + h.u1) / 2; fbx(MT, '#dcdcd6', F, ua - 0.33, ua + 0.33, h.y0 + 0.02, h.y0 + 0.45, -0.25, h.D); fbx(MT, '#9fa09b', F, ua - 0.28, ua + 0.28, h.y0 + 0.08, h.y0 + 0.4, -0.26, -0.25); }
          slab(TR, C.sill || C.stone, F, h.u0 - 0.1, h.u1 + 0.1, h.y0 - 0.13, h.y0, -0.06, 0.18);                 // sill
          if (c === o.brick && o.heads) slab(TR, C.stone, F, h.u0 - 0.12, h.u1 + 0.12, h.y1, h.y1 + 0.24, -0.015, 0);   // stone head
        }
      }
      for (const d of doors) {
        const h = { u0: d - 1.6, u1: d + 1.6, y0: 0, y1: 3.0 }, at = F.P(d, 0, 0);
        kit.entrance(at[0], at[2], F.n[0], F.n[2]);
        if (o.doorStyle === 'classic') {      // a panelled door pair under a fanlight, white pilasters and a pediment
          door(F, d, 0.35, { w: 3.2, h: 2.66, y0: 0.34, leaf: 2.1, wood: true, frame: C.frame, door: C.doorP || '#2f4a3a', pullC: '#b08d4a', glass: C.glass }); slab(TR, C.conc, F, h.u0, h.u1, 0, 0.34, 0, 0.36);
          for (const u of [h.u0 - 0.55, h.u1 + 0.05]) slab(MT, C.frame, F, u, u + 0.5, 0, 3.3, -0.14, 0);
          slab(MT, C.frame, F, h.u0 - 0.7, h.u1 + 0.7, 3.3, 3.65, -0.24, 0);
          const p0 = F.P(h.u0 - 0.7, 3.65, -0.24), p1 = F.P(h.u1 + 0.7, 3.65, -0.24), pm = F.P(d, 4.35, -0.24);
          tri(MT, C.frame, p0, p1, pm, F.n);
          const q0 = F.P(h.u0 - 0.7, 3.65, 0), q1 = F.P(h.u1 + 0.7, 3.65, 0), qm = F.P(d, 4.35, 0);
          quad(MT, C.frame, p0, pm, qm, q0, [-F.d[0], 1, -F.d[2]]); quad(MT, C.frame, pm, p1, q1, qm, [F.d[0], 1, F.d[2]]);
          slab(TR, C.conc, F, h.u0 - 1.0, h.u1 + 1.0, 0, 0.17, -1.4, 0); slab(TR, C.conc, F, h.u0 - 0.7, h.u1 + 0.7, 0.17, 0.34, -0.8, 0);
          continue;
        }
        // (in a glass zone the doors stand in its curtain wall, which leaves them free: see below)
        const zone = gz.some(g => inZone(g, d));
        door(F, d, zone ? ZP + 0.03 : 0.35, { w: 3.2, h: 2.93, leaf: 2.3, y0: 0.07, frame: C.door, glass: C.glassT, pull: 'bar' });
        if (zone) { sq(MT, C.mull, F, h.u0, 0, h.y1, ZP, 0.36, -1); sq(MT, C.mull, F, h.u1, 0, h.y1, ZP, 0.36, 1); hq(MT, C.mull, F, h.u0, h.u1, h.y1 - 0.01, ZP, 0.36, -1); }
        slab(MT, C.white, F, h.u0 - 0.8, h.u1 + 0.8, 3.25, 3.55, -2.4, 0);       // a flat white canopy
        fbx(MT, C.whiteS, F, h.u0 - 0.8, h.u1 + 0.8, 3.2, 3.25, -2.4, 0);
        hq(TR, C.conc, F, h.u0 - 1.0, h.u1 + 1.0, 0.07, -3.0, 0.36, 1);
      }
      // stone floor bands (sill height) across the brick body
      if (o.bands) for (let f = 1; f < nF; f++) { const y = fl[f] + 0.72; if (y > yb && y < yst) slab(TR, C.stone, F, 0, L, y - 0.1, y + 0.02, -0.03, 0); }
      // cornice / coping
      if (!o.noCope) cope(TR, o.cope || C.stone, F, -0.12, L + 0.12, top, top + 0.38, -0.14, 0.4);
      if (o.corniceBand) slab(TR, C.stone, F, 0, L, top - 1.0, top - 0.45, -0.05, 0);
      // buff corner piers on convex corners of long-enough edges
      if (o.piers && L > 7) {
        const fwd = Math.hypot(F.px - e.a[0], F.pz - e.a[1]) < 0.01, n = ring.length;
        const v0 = fwd ? e.i : (e.i + 1) % n, v1 = fwd ? (e.i + 1) % n : e.i;
        const inG = (u) => gz.some(g => u > g.u0 - 1.2 && u < g.u1 + 1.2);
        if (convexAt(v0) && !inG(0.45)) slab(TR, C.stone, F, 0, 0.9, yb, top, -0.07, 0);
        if (convexAt(v1) && !inG(L - 0.45)) slab(TR, C.stone, F, L - 0.9, L, yb, top, -0.07, 0);
      }
      // glass zones: a curtain wall a little proud of the brick, silver mullions on a floor grid
      for (const g of gz) {
        const P = ZP, u0 = g.u0, u1 = g.u1, n = Math.max(1, Math.round((u1 - u0) / 1.55));
        const dz = doors.filter(d => inZone(g, d)).sort((a, b) => a - b), yd = dz.length ? 3.0 : g.y0;   // the doors' height is kept clear
        const free = []; let uf = u0; for (const d of dz) { if (d - 1.6 > uf + 0.05) free.push([uf, d - 1.6]); uf = d + 1.6; } if (dz.length && uf < u1 - 0.05) free.push([uf, u1]);
        fq(GL, C.glassT, F, u0, u1, yd, g.y1, P + 0.06); for (const [a, b] of free) fq(GL, C.glassT, F, a, b, g.y0, yd, P + 0.06);
        sq(MT, C.mull, F, u0, g.y0, g.y1, P, 0, -1); sq(MT, C.mull, F, u1, g.y0, g.y1, P, 0, 1);
        hq(MT, C.mull, F, u0, u1, g.y1, P, 0, 1); hq(MT, C.mull, F, u0, u1, g.y0, P, 0, -1);
        for (let k = 0; k <= n; k++) { const u = u0 + (u1 - u0) * k / n; fbx(MT, C.mull, F, Math.max(u0, u - 0.05), Math.min(u1, u + 0.05), dz.some(d => Math.abs(u - d) < 1.6) ? yd : g.y0, g.y1, P - 0.06, P + 0.06); }
        for (let y = g.y0; y <= g.y1 + 0.01; y += (o.gStep || 3.15) / 2) for (const [a, b] of dz.length && y < yd ? free : [[u0, u1]]) fbx(MT, C.mull, F, a, b, Math.min(y, g.y1) - 0.05, Math.min(y, g.y1) + 0.05, P - 0.05, P + 0.06);
      }
    }
    // the roof: a light membrane inside the coping, rooftop units
    if (!o.noRoof) ext(RF, o.roofCol || C.roof, kit.offset(ring, -0.15), top - 0.5, top + 0.12);
    for (const [x, z, w, d] of o.rtus || []) rtu(x, z, w, d, top + 0.12, 1.5);
  }
  // (finishSteps: the same as a generator, pausing between buckets, for a build that yields; finish runs it straight through)
  function finish(opts) { const it = finishSteps(opts); let r = it.next(); while (!r.done) r = it.next(); return r.value; }
  function* finishSteps(opts = {}) {
    const fin = function* (M) {
      for (const [c, T] of Object.entries(M.t)) {
        if (!T.length) continue;
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(T.done(), 3)); g.computeVertexNormals();
        kit.tint(g, c); M.g.push(g);
        yield;
      }
      M.t = {};
      for (const g of M.g) if (!g.attributes.normal) g.computeVertexNormals();
      return M.g;
    };
    const mats = {
      BR: kit.material({ color: '#ffffff', kind: 0, vertexColors: true }),
      TR: kit.material({ color: '#ffffff', kind: 2, rough: 0.85, vertexColors: true }),
      GL: kit.material({ color: '#ffffff', kind: 4, vertexColors: true }),
      MT: kit.material({ color: '#ffffff', kind: 5, rough: 0.5, metal: 0.4, vertexColors: true }),
      RF: kit.material({ color: '#ffffff', kind: opts.roofKind ?? 2, rough: 0.8, vertexColors: true }),
    };
    const group = new THREE.Group();
    let tris = 0;
    for (const [k, M] of Object.entries({ BR, TR, GL, MT, RF })) {
      const gs = yield* fin(M); if (!gs.length) continue;
      yield;
      const mesh = yield* kit.mergeSteps(gs, mats[k], { shadow: true })   // glass casts too: mullions alone threw a fishnet on the street;
      tris += mesh.geometry.attributes.position.count / 3;
      group.add(mesh);
      yield;
    }
    group.userData.tris = tris;
    for (const M of [BR, TR, GL, MT, RF]) M.g.length = 0;
    return group;
  }

  const K = { place: null, noteDoor, THREE, BR, TR, GL, MT, RF, HC, hall, mkRnd, add, tri, quad, sheet, bx, cyl, ext, beam, hpave, rr, frame, rectFrames, ringFrames, gable, fbx, fcyl, fq, bq, hq, sq, slab, cope, wall, sash, door, hip, flatRoof, rtu, sign, letters, finish, finishSteps };
  return K;
}
