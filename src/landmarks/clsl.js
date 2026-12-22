// Chemical and Life Sciences Laboratory (CLSL), 601 S. Goodwin Avenue: the 1990s laboratory complex of the School of
// Chemical Sciences (built 1993-97 as a five-storey addition to Roger Adams Lab). Two OSM buildings, modelled from
// photos of the Goodwin Avenue (east) front taken from across the street and from the south-east corner:
//  - Building A, a long red-brick lab bar along Goodwin: limestone base, a white string course over the ground floor
//    (wide grouped windows), tall slot windows through the second and third floors, a row of punched windows on the
//    fourth, a continuous ribbon window in the top storey under a deep white fascia; a brick mechanical penthouse set
//    back on the roof, ending at the north in a grey louvred plant room fronted by three white exhaust stacks in a
//    white steel frame. At the south end a taller brick block (four storey-high slot windows) with a full-height
//    green-glass stair tower at the corner; a dark glazed slot where the bar steps back.
//  - the gateway: the top two storeys bridge over a three-storey-high passage on slender white columns, framed by two
//    green-glass lobby boxes (white frames, a white slab line) with entrance doors; brick-paved floor under the bridge,
//    limestone cheek walls, hedges along the street. The passage is the walk west towards Mathews Avenue.
//  - Building B & C (north of the passage): the same lab language around its courtyards; on Goodwin a cluster of
//    towers: a dark-glass stair tower, the tallest brick shaft with a louvre slot and a big white exhaust stack braced
//    to it, a light green-glass stair, and a set-back north block with another glass strip; brick penthouses with
//    louvres, rooftop units and lab stacks.
// The north, west and courtyard fronts of B & C and the west front of A were not photographed: they continue the same
// facade system (inferred), as do the entrances and canopies there. "The Landing" in the north courtyard belongs to
// north-east-art.js and is left untouched.
import { drawDoor } from './door-kit.js';
import { GROUND } from '../layers.js';
export const meta = { name: 'Chemical and Life Sciences Laboratory', osm: ['w137759341', 'w137759340'] };

export function build(kit) {
  const { THREE } = kit;
  const V3 = THREE.Vector3, V2 = THREE.Vector2;

  // ---------------------------------------------------------------- colours (vertex tints)
  const C = { brick: '#86503d', brickT: '#874734', white: '#e8e7e2', lime: '#d3cdbf', soffit: '#dddbd4', conc: '#b8b3a9', paver: '#86584a', cheek: '#cfc9bb', mulch: '#3e3127', stair: '#67766f' };
  const K = { frame: '#c4c9c9', dark: '#2d3235', roof: '#6b6a67', louvre: '#8f9394', louvreD: '#5d6264', rail: '#35393b', stack: '#e3e5e2', unit: '#a8abaa', door: '#3b4043', lamp: '#2f3234' };

  // ---------------------------------------------------------------- buckets and low-level helpers
  const mk = (vc, col) => ({ g: [], t: {}, vc, col });
  const Bk = mk(true, C.brick), Tr = mk(true, C.white), Gl = mk(false, '-'), Gg = mk(false, '-'), Mt = mk(true, K.frame);
  const add = (M, g) => { if (M.vc) kit.tint(g, M.col); M.g.push(g); return g; };
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const crs = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  function tri(M, a, b, c, hint) {
    const T = M.t[M.col] || (M.t[M.col] = []);
    if (hint && dot(crs(sub(b, a), sub(c, a)), hint) < 0) T.push(...a, ...c, ...b); else T.push(...a, ...b, ...c);
  }
  function quad(M, a, b, c, d, hint) { tri(M, a, b, c, hint); tri(M, a, c, d, hint); }
  const bx = (M, x0, x1, y0, y1, z0, z1) => add(M, kit.box(x1 - x0, y1 - y0, z1 - z0, (x0 + x1) / 2, y0, (z0 + z1) / 2));
  function beam(M, p, q, a, b, up = [0, 1, 0]) {
    const P = new V3(...p), Q = new V3(...q), L = P.distanceTo(Q);
    const g = new THREE.BoxGeometry(a, b, L);
    g.applyMatrix4(new THREE.Matrix4().lookAt(P, Q, new V3(...up)));
    g.translate((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2); add(M, g);
  }
  const cyl = (M, r0, r1, h, x, y, z, seg = 16, open = false) => add(M, kit.cyl(r0, r1, h, x, y, z, seg, open));
  const ext = (M, ring, y0, y1) => add(M, kit.extrude(ring, y0, y1));

  // A facade plane: origin (px,pz) is its left end seen from outside, (nx,nz) the outward normal, u runs along it.
  // Depth 'dep' is measured inward from the wall face; negative = in front of it.
  function frame(px, pz, nx, nz) {
    const dx = nz, dz = -nx;
    const m = new THREE.Matrix4().makeBasis(new V3(dx, 0, dz), new V3(0, 1, 0), new V3(nx, 0, nz)).setPosition(px, 0, pz);
    return { m, n: [nx, 0, nz], d: [dx, 0, dz], P: (u, y, dep = 0) => [px + dx * u - nx * dep, y, pz + dz * u - nz * dep] };
  }
  function fbx(M, fr, u0, u1, y0, y1, d0, d1) {
    if (u1 - u0 < 0.005 || y1 - y0 < 0.005) return;
    const g = new THREE.BoxGeometry(u1 - u0, y1 - y0, d1 - d0);
    g.translate((u0 + u1) / 2, (y0 + y1) / 2, -(d0 + d1) / 2); g.applyMatrix4(fr.m); return add(M, g);
  }
  const fquad = (M, fr, u0, u1, y0, y1, dep) => quad(M, fr.P(u0, y0, dep), fr.P(u1, y0, dep), fr.P(u1, y1, dep), fr.P(u0, y1, dep), fr.n);
  // brick wall plane at depth dep with real openings: reveals D deep, glass (h.G, default dark) at the back
  function wallAt(fr, u0, u1, y0, y1, dep, holes, col = C.brick) {
    Bk.col = col;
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
      fquad(h.G || Gl, fr, h.u0, h.u1, h.y0, h.y1, dep + h.D);
    }
    Bk.col = C.brick;
  }
  // light window frame just in front of the glass, with mullions (count) and transoms (heights)
  function frames(fr, h, o = {}) {
    const d = h.D - 0.03, t = o.t || 0.06; Mt.col = o.col || K.frame;
    const q = (a, b, c, e) => fquad(Mt, fr, a, b, c, e, d);
    q(h.u0, h.u0 + t, h.y0, h.y1); q(h.u1 - t, h.u1, h.y0, h.y1); q(h.u0 + t, h.u1 - t, h.y0, h.y0 + t); q(h.u0 + t, h.u1 - t, h.y1 - t, h.y1);
    const n = o.mull || 0;
    for (let i = 1; i <= n; i++) { const um = h.u0 + (h.u1 - h.u0) * i / (n + 1); q(um - 0.035, um + 0.035, h.y0 + t, h.y1 - t); }
    for (const y of o.tr || []) q(h.u0 + t, h.u1 - t, y - 0.035, y + 0.035);
    for (const [a, b] of o.panel || []) { Mt.col = K.dark; fquad(Mt, fr, h.u0 + t, h.u1 - t, a, b, d - 0.005); Mt.col = o.col || K.frame; }
    Mt.col = K.frame;
  }
  // a glass curtain wall: glass at depth dep, mullion boxes in front, horizontal bars at 'rows'
  function curtain(G, fr, u0, u1, y0, y1, dep, o = {}) {
    fquad(G, fr, u0, u1, y0, y1, dep);
    const n = Math.max(1, Math.round((u1 - u0) / (o.mw || 1.5)));
    Mt.col = o.col || K.frame;
    for (let i = 0; i <= n; i++) {
      const u = u0 + (u1 - u0) * i / n, w = (i === 0 || i === n) ? (o.edge ?? 0.1) : 0.045;
      if (w > 0) fbx(Mt, fr, Math.max(u0, u - w), Math.min(u1, u + w), y0, y1, dep - (o.md || 0.1), dep);
    }
    for (const y of o.rows || []) fbx(Mt, fr, u0, u1, y - 0.04, y + 0.04, dep - (o.md || 0.1) + 0.02, dep);
    Mt.col = K.frame;
  }

  // ---------------------------------------------------------------- levels (from the Goodwin photos, 4.4 m floors)
  const Y = { gw0: 1.3, gw1: 3.3, sc0: 3.6, sc1: 4.05, s0: 5.4, s1: 11.9, sp0: 8.4, sp1: 8.85, f0: 13.9, f1: 16.2,
    sill0: 17.55, sill1: 17.85, rb1: 20.3, fas1: 21.95, cop1: 22.1, roof: 21.8, sbTop: 26.4, sbBand: 26.95, sbCop: 27.08 };
  const MOD = 3.0, D1 = 0.3;           // window module, inner depth of the band boxes
  const inR = (u, rs, pad = 0) => !!rs && rs.some(([a, b]) => u > a - pad && u < b + pad);

  // ---------------------------------------------------------------- rings and edges
  function prepRing(pts) {
    const r = pts.map(p => p.slice());
    let A = 0; for (let i = 0; i < r.length; i++) { const a = r[i], b = r[(i + 1) % r.length]; A += a[0] * b[1] - b[0] * a[1]; }
    if (A > 0) r.reverse();
    const n = r.length, E = [];
    for (let i = 0; i < n; i++) {
      const a = r[i], b = r[(i + 1) % n], L = Math.hypot(b[0] - a[0], b[1] - a[1]), t = [(b[0] - a[0]) / L, (b[1] - a[1]) / L];
      E.push({ a, b, L, t, nn: [-t[1], t[0]], fr: frame(a[0], a[1], -t[1], t[0]), mid: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] });
    }
    for (let i = 0; i < n; i++) { const e = E[i], f = E[(i + 1) % n]; const cv = f.t[0] * e.nn[0] + f.t[1] * e.nn[1] < 0; e.cvxE = cv; f.cvxS = cv; e.next = f; f.prev = e; }
    return { r, E };
  }
  // world coordinate along an edge's axis -> u
  const uOf = (e, w) => Math.abs(e.t[0]) > Math.abs(e.t[1]) ? (w - e.a[0]) / e.t[0] : (w - e.a[1]) / e.t[1];
  const uR = (e, rs) => (rs || []).map(([w0, w1]) => { const a = uOf(e, w0), b = uOf(e, w1); return [Math.min(a, b), Math.max(a, b)]; });
  function attach(E, specs) {
    for (const e of E) {
      const s = specs.find(q => Math.hypot(q.m[0] - e.mid[0], q.m[1] - e.mid[1]) < 0.6) || {};
      e.s = Object.assign({ type: 'lab' }, s);
      e.noAll = uR(e, s.noAll); e.noLow = uR(e, s.noLow); e.noHigh = uR(e, s.noHigh); e.skipB = uR(e, s.skipB); e.rSkip = uR(e, s.rSkip);
      e.doors = (s.doors || []).map(w => uOf(e, w));
    }
  }
  // horizontal band boxes round a ring (corners owned by the incoming edge; see notes in the batch log)
  function bands(E, y0, y1, p, M, col, has) {
    M.col = col;
    const atEnd = (e) => has(e) && !e.skipB.some(([, b]) => b >= e.L - 0.01);
    for (const e of E) {
      if (!has(e)) continue;
      const pv = atEnd(e.prev);
      const s = !pv ? (e.cvxS ? -p : 0) : (e.cvxS ? D1 : p);
      const f = e.cvxE ? e.L + p : e.L;
      let segs = [[s, f]];
      for (const [a, b] of e.skipB) segs = segs.flatMap(([c, d]) => (b <= c || a >= d) ? [[c, d]] : [[c, a], [b, d]].filter(([x, y]) => y - x > 0.02));
      for (const [a, b] of segs) fbx(M, e.fr, a, b, y0, y1, -p, D1);
    }
    M.col = M === Tr ? C.white : M.col;
  }

  // ---------------------------------------------------------------- facade generators (lower zone, y 0 .. top)
  function modules(e) {
    const L = e.L, us = [];
    if (e.s.grid !== undefined) {         // module positions on a world grid g + k*MOD (so the rhythm runs on across joints)
      for (let k = -60; k <= 60; k++) { const u = uOf(e, e.s.grid + k * MOD); if (u >= 1.25 && u <= L - 1.25) us.push(u); }
      us.sort((a, b) => a - b);
    } else {
      const n = Math.floor((L - 2.5) / MOD) + 1, ph = (L - (n - 1) * MOD) / 2;
      for (let i = 0; i < n; i++) us.push(ph + i * MOD);
    }
    return us;
  }
  function door(fr, u, top = 3.0, w = 2.6) {
    const h = { u0: u - w / 2, u1: u + w / 2, y0: 0.02, y1: top, D: 0.3 };
    return h;
  }
  // the leaves, frame and handles of glass doors (door-kit.js) before the glass at depth dep
  function doorSet(fr, u, dep, o) {
    drawDoor({ pull: 'bar', ...o }, u, dep, (role, u0, u1, y0, y1, d0, d1) => {
      if (role === 'glass') return fquad(Gg, fr, u0, u1, y0, y1, d0);
      Mt.col = role === 'pull' ? '#c6cacc' : K.door; fbx(Mt, fr, u0, u1, y0, y1, d0, d1);
    });
  }
  function doorTrim(fr, h) {
    doorSet(fr, (h.u0 + h.u1) / 2, h.D - 0.01, { w: h.u1 - h.u0, h: h.y1 - h.y0, y0: h.y0 });
    // white cantilevered canopy
    Tr.col = C.white; fbx(Tr, fr, h.u0 - 0.7, h.u1 + 0.7, Y.sc0 + 0.01, Y.sc1 - 0.01, -1.7, 0.05);   // (it carries the string course on)
    Mt.col = K.dark; fbx(Mt, fr, h.u0 - 0.65, h.u1 + 0.65, Y.sc0 - 0.04, Y.sc0 + 0.01, -1.65, -0.02);
    Mt.col = K.frame; Tr.col = C.white;
  }
  function labFacade(e) {
    const fr = e.fr, L = e.L, s = e.s, top = s.top ?? Y.sill0, holes = [];
    if (L >= 3.4 && s.type === 'lab') {
      const us = modules(e).filter(u => !inR(u, e.noAll, 0.7));
      for (const u of us) {
        if (!inR(u, e.noLow, 0.7)) holes.push({ u0: u - 0.48, u1: u + 0.48, y0: Y.s0, y1: Y.s1, D: 0.24, k: 'slot' });
        if (!inR(u, e.noHigh, 0.7) && top > Y.f1) holes.push({ u0: u - 0.48, u1: u + 0.48, y0: Y.f0, y1: Y.f1, D: 0.24, k: 'f4' });
      }
      // ground floor: wide grouped windows under each pair of modules
      const low = us.filter(u => !inR(u, e.noLow, 0.7));
      for (let k = 0; k < low.length; k++) {
        const pair = k + 1 < low.length && Math.abs(low[k + 1] - low[k] - MOD) < 0.01;
        const uc = pair ? low[k] + MOD / 2 : low[k], w = pair ? 3.9 : 1.6;
        if (pair) k++;
        if (e.doors.some(d => Math.abs(d - uc) < w / 2 + 1.7)) continue;
        holes.push({ u0: uc - w / 2, u1: uc + w / 2, y0: Y.gw0, y1: Y.gw1, D: 0.2, k: 'g', n: pair ? 3 : 1 });
      }
      for (const d of e.doors) holes.push(Object.assign(door(fr, d), { k: 'door' }));
    }
    if (s.type === 'dark') holes.push({ u0: s.du0, u1: s.du1, y0: 0.6, y1: top - 0.1, D: 0.3, k: 'darkslot' });
    if (s.type === 'sb') {
      const c = uOf(e, s.c);
      for (let i = 0; i < s.n; i++) {
        const u = c + (i - (s.n - 1) / 2) * s.sp;
        holes.push({ u0: u - 0.5, u1: u + 0.5, y0: Y.s0, y1: Y.sbTop - 0.9, D: 0.24, k: 'tall' });
        if (!e.doors.some(d => Math.abs(d - u) < 2.0)) holes.push({ u0: u - 0.6, u1: u + 0.6, y0: Y.gw0, y1: Y.gw1, D: 0.2, k: 'g', n: 1 });
      }
      for (const d of e.doors) holes.push(Object.assign(door(fr, d), { k: 'door' }));
    }
    const w0 = s.wr ? Math.min(...uR(e, [s.wr])[0]) : 0, w1 = s.wr ? Math.max(...uR(e, [s.wr])[0]) : L;
    wallAt(fr, w0, w1, 0, top, 0, holes);
    for (const h of holes) {
      if (h.k === 'slot') frames(fr, h, { tr: [7.0, 10.3], panel: [[Y.sp0, Y.sp1]] });
      else if (h.k === 'f4') frames(fr, h, { tr: [h.y0 + 0.75] });
      else if (h.k === 'g') frames(fr, h, { mull: h.n, tr: [h.y0 + 1.35] });
      else if (h.k === 'tall') { const tr = []; for (let y = 6.6; y < h.y1 - 0.4; y += 2.2) tr.push(y); frames(fr, h, { tr, panel: [[8.6, 9.05], [13.0, 13.45], [17.4, 17.85], [21.8, 22.25]] }); }
      else if (h.k === 'darkslot') frames(fr, h, { col: K.dark, tr: [4.4, 8.8, 13.2] });
      else if (h.k === 'door') doorTrim(fr, h);
    }
  }
  // top storey: continuous ribbon window between the sill band and the fascia
  function ribbon(e) {
    const fr = e.fr; let segs = [[0, e.L]];
    for (const [a, b] of e.rSkip) segs = segs.flatMap(([c, d]) => (b <= c || a >= d) ? [[c, d]] : [[c, a], [b, d]].filter(([x, y]) => y - x > 0.05));
    for (const [a, b] of segs) {
      if (b - a < 0.6) continue;
      fquad(Gl, fr, a, b, Y.sill1, Y.rb1, 0.14);
      const n = Math.max(1, Math.round((b - a) / 1.5));
      Mt.col = K.frame;
      for (let i = 1; i < n; i++) { const u = a + (b - a) * i / n; fquad(Mt, fr, u - 0.045, u + 0.045, Y.sill1, Y.rb1, 0.1); }
      fquad(Mt, fr, a, b, 19.12, 19.2, 0.1);
    }
  }

  // ================================================================ BUILDING A (Goodwin bar, south block, stair)
  const XE = 264.8, XS = 261.8, XW = 248.9, ZA = -64.6;
  const GA = prepRing([[XE, ZA], [XE, 2.9], [XS, 2.9], [XS, 24.5], [258.0, 24.5], [258.0, 18.2], [XW, 18.2], [XW, 2.9], [XW, -51.7], [235.8, -51.7], [235.8, ZA]]);
  attach(GA.E, [
    { m: [XE, -30.85], grid: -63.0, noLow: [[-66, -51.9]] },
    { m: [263.3, 2.9], type: 'dark', du0: 0, du1: 0 },
    { m: [XS, 13.7], type: 'sb', top: Y.sbTop, wr: [2.9, 18.2], n: 4, sp: 2.9, c: 10.55, skipB: [[18.2, 24.8]] },
    { m: [259.9, 24.5], type: 'plain', top: Y.sbTop },
    { m: [258.0, 21.35], type: 'none' },
    { m: [253.45, 18.2], type: 'sb', top: Y.sbTop, n: 2, sp: 2.9, c: 251.3, doors: [255.6], skipB: [[254.3, 256.9]] },
    { m: [XW, 10.55], type: 'sb', top: Y.sbTop, n: 4, sp: 2.9, c: 10.55 },
    { m: [XW, -24.4], grid: -63.0, noAll: [[-14.6, -7.5]] },
    { m: [242.35, -51.7] },
    { m: [235.8, -58.15] },
    { m: [250.3, ZA], noAll: [[257.6, 266]] },
  ]);
  // the dark glazed slot on the return where the bar steps back to the south block
  { const e = GA.E.find(q => q.s.type === 'dark'); const a = uOf(e, 262.05), b = uOf(e, 262.95); e.s.du0 = Math.min(a, b); e.s.du1 = Math.max(a, b); }
  for (const e of GA.E) if (e.s.type !== 'none') labFacade(e);

  // ================================================================ BUILDING B & C
  const PB = prepRing([[261.2, -111.4], [261.2, -98.6], [XE, -98.6], [XE, -85.6], [217.0, -85.6], [217.0, -83.6], [200.3, -83.6], [200.3, -88.9],
    [192.7, -88.9], [192.7, -107.1], [199.7, -107.1], [199.7, -118.3], [225.3, -118.3], [225.3, -114.9], [216.5, -114.9], [216.5, -95.1],
    [222.6, -95.1], [222.6, -98.6], [248.8, -98.6], [248.8, -111.4]]);
  attach(PB.E, [
    { m: [261.2, -105.0], noAll: [[-102.6, -98.6]] },
    { m: [263.0, -98.6], type: 'none' },
    { m: [XE, -92.1], type: 'none' },
    { m: [240.9, -85.6], grid: 257.5, noAll: [[257.6, 266]], doors: [236.5], skipB: [[235.1, 237.9]] },
    { m: [217.0, -84.6], type: 'plain' },
    { m: [208.65, -83.6], doors: [208.6], skipB: [[207.2, 210.0]] },
    { m: [192.7, -98.0], doors: [-98.0], skipB: [[-99.4, -96.6]] },
    { m: [212.5, -118.3] },
    { m: [225.3, -116.6], type: 'plain' },
    { m: [216.5, -105.0], doors: [-106.0], skipB: [[-107.4, -104.6]] },
    { m: [222.6, -96.85], type: 'plain' },
    { m: [255.0, -111.4], doors: [255.0], skipB: [[253.6, 256.4]] },
  ]);
  for (const e of PB.E) if (e.s.type !== 'none') labFacade(e);

  // lower bands round both ground rings: limestone base, white string course over the ground floor
  for (const R of [GA, PB]) {
    const has = (e) => e.s.type !== 'none';
    bands(R.E, -0.3, 0.55, 0.06, Tr, C.lime, has);
    const sk = R.E.map(e => e.skipB); R.E.forEach(e => { e.skipB = e.skipB.concat(e.doors.map(d => [d - 1.4, d + 1.4])); });
    bands(R.E, Y.sc0, Y.sc1, 0.08, Tr, C.white, has);
    R.E.forEach((e, i) => { e.skipB = sk[i]; });
  }

  // ================================================================ upper ring: ribbon, sill band, fascia, coping, roof
  const U = prepRing([[XE, 2.9], [XE, -98.6], [261.2, -98.6], [261.2, -111.4], [248.8, -111.4], [248.8, -98.6], [222.6, -98.6], [222.6, -95.1],
    [216.5, -95.1], [216.5, -114.9], [225.3, -114.9], [225.3, -118.3], [199.7, -118.3], [199.7, -107.1], [192.7, -107.1], [192.7, -88.9],
    [200.3, -88.9], [200.3, -83.6], [217.0, -83.6], [217.0, -85.6], [258.4, -85.6], [258.4, ZA], [235.8, ZA], [235.8, -51.7], [XW, -51.7],
    [XW, 3.4], [XS, 3.4], [XS, 2.9]]);
  attach(U.E, [
    { m: [XE, -47.85], rSkip: [[-98.7, -85.5]] },
    { m: [263.0, -98.6], type: 'none' },
    { m: [XW, -24.15], rSkip: [[2.9, 3.5]], skipB: [[2.9, 3.6]] },
    { m: [255.35, 3.4], type: 'none' },
    { m: [XS, 3.15], type: 'none' },
    { m: [261.2, -105.0], rSkip: [[-102.6, -98.5]] },
  ]);
  for (const e of U.E) if (e.s.type !== 'none') ribbon(e);
  {
    const hasT5 = (e) => e.s.type !== 'none' || Math.abs(e.mid[1] + 98.6) < 0.1;   // the bands wrap round the tower's north side
    bands(U.E, Y.sill0, Y.sill1, 0.1, Tr, C.white, hasT5);
    bands(U.E, Y.rb1, Y.fas1, 0.14, Tr, C.white, hasT5);
    bands(U.E, Y.fas1, Y.cop1, 0.2, Tr, C.lime, hasT5);
    // corner posts at the convex corners of the ribbon
    Mt.col = K.frame;
    for (const e of U.E) if (e.cvxE && e.s.type !== 'none' && e.next.s.type !== 'none') fbx(Mt, e.fr, e.L - 0.14, e.L + 0.06, Y.sill1, Y.rb1, -0.06, 0.14);
  }
  Mt.col = K.roof; ext(Mt, kit.offset(U.r, -0.25), Y.roof - 0.1, Y.roof);

  // ================================================================ A: south block top, stair tower, penthouse, stacks
  const P = prepRing([[XS, -62.0], [XS, 24.5], [258.0, 24.5], [258.0, 18.2], [XW, 18.2], [XW, 2.9], [250.4, 2.9], [250.4, -62.0]]);
  attach(P.E, []);
  bands(P.E, Y.sbTop, Y.sbBand, 0.12, Tr, C.white, () => true);
  bands(P.E, Y.sbBand, Y.sbCop, 0.18, Tr, C.lime, () => true);
  Mt.col = K.roof; ext(Mt, kit.offset(P.r, -0.25), 26.7, 26.8);
  // penthouse: brick (south part) and the grey louvred plant room at the north end
  bx(Bk, 250.4, XS, Y.roof, Y.sbTop, -52.0, 2.9);
  { const f = frame(XW, 2.9, 0, -1); quad(Bk, f.P(0, Y.roof), f.P(-1.5, Y.roof), f.P(-1.5, Y.sbTop), f.P(0, Y.sbTop), [0, 0, -1]); }
  Mt.col = K.louvreD; bx(Mt, 250.5, XS - 0.05, Y.roof, Y.sbTop, -62.0, -52.0);
  {
    Mt.col = K.louvre;
    for (let z = -61.7; z < -52.1; z += 0.42) bx(Mt, XS - 0.05, XS + 0.14, Y.roof + 0.5, Y.sbTop - 0.3, z - 0.05, z + 0.05);
    for (let x = 250.8; x < XS - 0.2; x += 0.42) bx(Mt, x - 0.05, x + 0.05, Y.roof + 0.5, Y.sbTop - 0.3, -62.14, -61.95);
    // a few louvre panels in the brick penthouse
    // louvre panels in the brick penthouse's back (west) wall; the Goodwin side is plain brick in the photos
    for (const z of [-44, -26, -10]) { bx(Mt, 250.3, 250.42, 22.6, 25.2, z - 1.6, z + 1.6); for (let y = 22.8; y < 25.1; y += 0.3) bx(Mt, 250.24, 250.4, y, y + 0.06, z - 1.55, z + 1.55); }
  }
  // three white exhaust stacks on the roof in front of the plant room, in a white steel frame
  {
    Mt.col = K.stack;
    const zs = [-60.4, -57.9, -55.4], xs = 263.15, r = 0.78;
    for (const z of zs) {
      cyl(Mt, r + 0.18, r + 0.25, 1.2, xs, Y.roof, z, 16);
      cyl(Mt, r, r, 31.6 - Y.roof - 1.2, xs, Y.roof + 1.2, z, 16, true);
      cyl(Mt, r + 0.09, r + 0.09, 0.35, xs, 29.9, z, 16, true);
      cyl(Mt, r + 0.06, r + 0.06, 0.22, xs, 31.4, z, 16, true);
      Mt.col = K.dark; add(Mt, new THREE.CircleGeometry(r - 0.03, 16).rotateX(-Math.PI / 2).translate(xs, 31.3, z)); Mt.col = K.stack;
    }
    // frame: rails through the stacks at the penthouse top, ties back to the plant room, two posts
    for (const y of [26.55, 27.0]) bx(Mt, xs - 0.08, xs + 0.08, y, y + 0.16, -61.9, -53.6);
    for (const z of [-61.7, -53.8]) { bx(Mt, XS, xs + 0.1, 26.55, 26.71, z - 0.08, z + 0.08); bx(Mt, xs - 0.1, xs + 0.1, Y.roof, 27.16, z - 0.1, z + 0.1); }
    for (const z of zs) bx(Mt, XS, xs - r, 26.95, 27.11, z - 0.06, z + 0.06);
  }
  // rooftop units on the penthouse roof
  Mt.col = K.unit;
  for (const [x, z, w, d, h] of [[256, -30, 4.5, 3.0, 1.6], [255.5, -12, 3.0, 2.2, 1.2], [254, -45, 2.4, 2.4, 1.0]]) bx(Mt, x - w / 2, x + w / 2, 26.8, 26.8 + h, z - d / 2, z + d / 2);
  for (const [x, z] of [[253, -24], [258.5, 8], [252.5, 12]]) { cyl(Mt, 0.45, 0.55, 1.1, x, 26.8, z, 10); Mt.col = K.dark; cyl(Mt, 0.5, 0.5, 0.08, x, 27.9, z, 10); Mt.col = K.unit; }

  // stair tower at the south-east corner: full-height green glass on its east and west faces (stair flights behind)
  {
    const faces = [frame(XS, 24.5, 1, 0), frame(258.0, 18.2, -1, 0)];
    for (const f of faces) {
      const L = 6.3, a = f === faces[0] ? 0.02 : 0, b = f === faces[0] ? L : L - 0.02;   // (2 cm in from the south wall's plane)
      Tr.col = C.lime; fbx(Tr, f, a, b, -0.3, 0.45, -0.06, 0.3);
      curtain(Gg, f, a, b, 0.45, Y.sbTop, 0.06, { mw: 1.55, rows: [1.9, 3.3, 4.7, 6.1, 7.5, 8.9, 10.3, 11.7, 13.1, 14.5, 15.9, 17.3, 18.7, 20.1, 21.5, 22.9, 24.3, 25.6], md: 0.12, edge: 0.14 });
      // stair flights and landings seen through the glass: pale diagonal strips just in front of the glass
      Tr.col = C.stair;
      for (let k = 0; k < 6; k++) {
        const yb = 0.9 + k * 4.4, hf = 2.2;
        for (const [ua, ub, ya] of [[0.9, 5.4, yb], [5.4, 0.9, yb + hf]]) {
          quad(Tr, f.P(ua, ya, 0.035), f.P(ub, ya + hf, 0.035), f.P(ub, ya + hf + 0.15, 0.035), f.P(ua, ya + 0.15, 0.035), f.n);
        }
        quad(Tr, f.P(0.15, yb + hf - 0.05, 0.035), f.P(0.9, yb + hf - 0.05, 0.035), f.P(0.9, yb + hf + 0.25, 0.035), f.P(0.15, yb + hf + 0.25, 0.035), f.n);
        quad(Tr, f.P(5.4, yb + 2 * hf - 0.05, 0.035), f.P(6.15, yb + 2 * hf - 0.05, 0.035), f.P(6.15, yb + 2 * hf + 0.25, 0.035), f.P(5.4, yb + 2 * hf + 0.25, 0.035), f.n);
      }
      Tr.col = C.white;
    }
  }

  // ================================================================ A: north-east lobby box (green glass, wraps the corner)
  function glassBox(ring, faces, top, doorsOn) {
    Tr.col = C.lime; ext(Tr, kit.offset(ring, 0.06), -0.3, 0.3);
    Tr.col = C.white; ext(Tr, kit.offset(ring, 0.3), 3.55, 3.95);
    ext(Tr, kit.offset(ring, 0.12), top - 0.42, top);
    for (const [f, L] of faces) {
      curtain(Gg, f, 0, L, 0.3, top - 0.42, 0, { mw: 1.5, rows: [1.15, 2.35, 5.3, 6.6, 7.9, 9.2, 10.45], md: 0.12, edge: 0.15 });
    }
    // doors: dark frames standing just before the glass and its plinth, down to the paving
    for (const [f, u, n] of doorsOn) {
      const w = n > 1 ? 2.2 : 1.2, m = u + n / 2, a = m - w / 2, b = m + w / 2;
      doorSet(f, m, -0.13, { w, h: 2.5, y0: 0.05 });
      Mt.col = K.door; fbx(Mt, f, a - 0.06, a, 0.05, 2.61, -0.2, 0); fbx(Mt, f, b, b + 0.06, 0.05, 2.61, -0.2, 0); fbx(Mt, f, a, b, 2.55, 2.61, -0.2, 0);
    }
    Mt.col = K.frame;
  }
  const BOXA = [[XE, -52.4], [266.0, -52.4], [266.0, -65.8], [258.6, -65.8], [258.6, ZA], [XE, ZA]];
  glassBox(BOXA, [[frame(266.0, -52.4, 1, 0), 13.4], [frame(266.0, -65.8, 0, -1), 7.4], [frame(XE, -52.4, 0, 1), 1.2], [frame(258.6, -65.8, -1, 0), 1.2]], 12.0,
    [[frame(266.0, -65.8, 0, -1), 2.2, 2], [frame(266.0, -65.8, 0, -1), 5.0, 1]]);
  Tr.col = C.white;
  for (const [x, z] of [[266.0, -52.4], [266.0, -65.8], [258.6, -65.8]]) bx(Tr, x - 0.17, x + 0.17, 0.3, 11.58, z - 0.17, z + 0.17);
  kit.collideBox((XE + 266.1) / 2, (-52.3 - 65.9) / 2, 266.1 - XE + 0.1, 13.6, 0, 12);
  kit.collideBox((258.5 + XE) / 2, (-65.9 + ZA) / 2, XE - 258.5, 1.3, 0, 12);

  // ================================================================ B: south-east lobby box under the bridge
  const BOXB = [[259.0, -85.6], [264.9, -85.6], [264.9, -80.8], [259.0, -80.8]];
  glassBox(BOXB, [[frame(264.9, -80.8, 1, 0), 4.8], [frame(259.0, -80.8, 0, 1), 5.9], [frame(259.0, -85.6, -1, 0), 4.8]], 12.0,
    [[frame(259.0, -80.8, 0, 1), 1.9, 2]]);
  Tr.col = C.white;
  for (const [x, z] of [[264.9, -80.8], [259.0, -80.8]]) bx(Tr, x - 0.17, x + 0.17, 0.3, 11.58, z - 0.17, z + 0.17);
  kit.collideBox(261.95, -83.2, 6.1, 5.0, 0, 12);

  // ================================================================ the bridge over the passage
  // (you walk under it: the outline of B & C ends at its lobby box, not at A's)
  kit.reshapeFootprint('w137759340', (r) => r.map(([x, z]) => (z > -70 ? [x, -81] : [x, z])));
  {
    const yb = 12.0;
    for (const [f, ws] of [[frame(XE, ZA, 1, 0), [1.4, 4.4, 7.4, 10.4, 13.4, 16.4, 19.4]], [frame(258.4, -85.6, -1, 0), [1.6, 4.6, 7.6, 10.6, 13.6, 16.6, 19.6]]]) {
      const holes = ws.map(u => ({ u0: u - 0.48, u1: u + 0.48, y0: Y.f0, y1: Y.f1, D: 0.24 }));
      wallAt(f, 0, 21.0, yb, Y.sill0, 0, holes);
      for (const h of holes) frames(f, h, { tr: [h.y0 + 0.75] });
      // a thin white drip at the bridge's lower edge
      Tr.col = C.white; fbx(Tr, f, 0, 21.0, yb - 0.02, yb + 0.22, -0.05, 0.25);
    }
    Tr.col = C.soffit; quad(Tr, [258.4, yb, -85.6], [XE, yb, -85.6], [XE, yb, ZA], [258.4, yb, ZA], [0, -1, 0]);
    // soffit lights
    Tr.col = '#f4f2ea'; for (const z of [-68, -72.5, -77]) for (const x of [260.4, 262.8]) quad(Tr, [x - 0.3, yb - 0.02, z - 0.3], [x + 0.3, yb - 0.02, z - 0.3], [x + 0.3, yb - 0.02, z + 0.3], [x - 0.3, yb - 0.02, z + 0.3], [0, -1, 0]);
    // slender white columns
    Tr.col = C.white;
    for (const [x, z] of [[264.15, -66.45], [264.15, -80.1], [259.1, -66.45], [259.1, -80.1]]) {
      cyl(Tr, 0.5, 0.52, 0.35, x, -0.1, z, 16);
      cyl(Tr, 0.38, 0.38, yb - 0.25, x, 0.25, z, 16, true);
      cyl(Tr, 0.5, 0.42, 0.2, x, yb - 0.2, z, 16);
      kit.collideCircle(x, z, 0.45, yb);
    }
    // brick paving under the bridge and out to the sidewalk, limestone edging
    Bk.col = C.paver; bx(Bk, 258.4, 272.0, -0.32, GROUND.over, -80.6, -66.0);
    Tr.col = C.conc; for (const z of [-80.75, -65.85]) bx(Tr, 258.4, 272.0, -0.26, GROUND.on(GROUND.over, 2), z - 0.15, z + 0.15);
    for (let x = 260; x < 272; x += 3) bx(Tr, x - 0.12, x + 0.12, -0.28, GROUND.on(GROUND.over), -80.6, -66.0);
    // limestone cheek walls flanking the walk to the street
    Tr.col = C.cheek;
    for (const z of [-66.6, -80.0]) { bx(Tr, 266.3, 271.0, -0.3, 0.75, z - 0.22, z + 0.22); bx(Tr, 266.2, 271.1, 0.75, 0.85, z - 0.28, z + 0.28); kit.collideBox(268.65, z, 4.8, 0.5, 0, 0.85); }
    // a street light at the gateway
    Mt.col = K.lamp; cyl(Mt, 0.09, 0.13, 7.5, 268.3, 0, -67.4, 8); beam(Mt, [268.3, 7.4, -67.4], [269.8, 7.6, -67.4], 0.08, 0.08);
    bx(Mt, 269.5, 270.3, 7.35, 7.55, -67.65, -67.15); kit.collideCircle(268.3, -67.4, 0.2, 3);
  }

  // ================================================================ B: the tower cluster on Goodwin
  {
    const xb = 261.0, xf = 265.2;
    // brick piers and the tall shaft
    bx(Bk, xb, xf, 0, 26.0, -87.2, -85.6);
    bx(Bk, xb, xf, 0, 30.6, -95.0, -91.2);
    bx(Bk, xb, xf, 0, 26.0, -98.6, -97.4);
    Tr.col = C.lime; for (const [z0, z1] of [[-87.2, -85.6], [-95.0, -91.2], [-98.6, -97.4]]) { bx(Tr, xf - 0.3, xf + 0.06, -0.3, 0.55, z0 - (z0 < -98 ? 0.06 : 0), z1 + (z1 > -86 ? 0.06 : 0)); }
    Tr.col = C.white; for (const [z0, z1] of [[-87.2, -85.6], [-95.0, -91.2], [-98.6, -97.4]]) bx(Tr, xf - 0.3, xf + 0.08, Y.sc0, Y.sc1, z0 - (z0 < -98 ? 0.08 : 0), z1 + (z1 > -86 ? 0.08 : 0));
    Tr.col = C.white; bx(Tr, xb - 0.1, xf + 0.1, 30.6, 31.0, -95.1, -91.1);
    for (const [z0, z1] of [[-87.2, -85.6], [-98.6, -97.4]]) bx(Tr, xb, xf + 0.05, 25.75, 26.05, z0 - 0.02, z1 + 0.02);   // the cap 2 cm wider than the fin (flush sides fought)
    // louvre slot near the top of the shaft
    Mt.col = K.louvreD; bx(Mt, xf - 0.05, xf + 0.02, 26.6, 30.0, -92.0, -91.5);
    Mt.col = K.louvre; for (let y = 26.75; y < 29.9; y += 0.25) bx(Mt, xf - 0.02, xf + 0.08, y, y + 0.05, -92.0, -91.5);
    // dark-glass stair (z -91.2..-87.2) and light green-glass stair (z -97.4..-95.0), each with a white cap
    for (const [z0, z1, G, top] of [[-91.2, -87.2, Gl, 24.6], [-97.4, -95.0, Gg, 25.0]]) {
      bx(Bk, xb, xf - 0.3, 0, top, z0, z1);
      const f = frame(xf - 0.2, z1, 1, 0), L = z1 - z0, rows = [];
      for (let y = 1.75; y < top - 0.5; y += 1.47) rows.push(y);
      Tr.col = C.lime; fbx(Tr, f, 0, L, -0.3, 0.45, -0.1, 0.1);
      curtain(G, f, 0, L, 0.45, top, 0.05, { mw: G === Gl ? 1.35 : 1.2, rows, md: 0.12, edge: 0.1 });
      if (G === Gg) {
        Tr.col = C.stair;
        for (let k = 0; k < 6; k++) { const yb = 0.9 + k * 4.4; for (const [ua, ub, ya] of [[0.2, 2.2, yb], [2.2, 0.2, yb + 2.2]]) quad(Tr, f.P(ua, ya, 0.025), f.P(ub, ya + 2.2, 0.025), f.P(ub, ya + 2.5, 0.025), f.P(ua, ya + 0.3, 0.025), f.n); }
      }
      Tr.col = C.white; bx(Tr, xb, xf + 0.1, top, 25.9, z0, z1);
    }
    kit.collideBox((XE + xf) / 2, -92.1, xf - XE + 0.1, 13.0, 0, 26);
    // a small white plant room on the roof by the towers, and the big white stack braced to the shaft
    Tr.col = C.white; bx(Tr, 259.2, 264.2, Y.roof, 24.0, -85.4, -81.6);
    Mt.col = K.louvre; for (let z = -85.1; z < -81.8; z += 0.3) bx(Mt, 264.2, 264.32, 22.3, 23.6, z - 0.04, z + 0.04);
    Mt.col = K.stack;
    const sx = 260.2, sz = -88.6, r = 0.85;
    cyl(Mt, r + 0.2, r + 0.28, 1.0, sx, Y.roof, sz, 16);
    cyl(Mt, r, r, 33.2 - Y.roof - 1.0, sx, Y.roof + 1.0, sz, 16, true);
    cyl(Mt, r + 0.1, r + 0.1, 0.4, sx, 31.2, sz, 16, true);
    cyl(Mt, r + 0.07, r + 0.07, 0.25, sx, 33.0, sz, 16, true);
    Mt.col = K.dark; add(Mt, new THREE.CircleGeometry(r - 0.03, 16).rotateX(-Math.PI / 2).translate(sx, 33.0, sz)); Mt.col = K.stack;
    for (const y of [29.6, 31.8]) { beam(Mt, [sx, y, sz], [264.3, y, sz], 0.18, 0.18); beam(Mt, [264.3, y, sz], [264.3, y, -91.2], 0.18, 0.18); }
    beam(Mt, [264.3, 31.9, sz], [264.3, 24.0, -85.0], 0.16, 0.16, [1, 0, 0]);
    beam(Mt, [264.3, 25.9, sz], [264.3, 31.8, sz], 0.18, 0.18, [1, 0, 0]);
  }
  // north block: a light glass stair strip on its Goodwin face
  {
    const x = 261.2, z0 = -102.4, z1 = -98.9;
    bx(Bk, x - 0.3, x + 0.5, 0, 25.4, z0, z0 + 0.4); bx(Bk, x - 0.3, x + 0.5, 0, 25.4, z1 - 0.4, z1);
    bx(Bk, x - 0.3, x + 0.2, 0, 24.6, z0 + 0.4, z1 - 0.4);
    const f = frame(x + 0.3, z1 - 0.4, 1, 0), L = z1 - z0 - 0.8, rows = [];
    for (let y = 1.75; y < 24.2; y += 1.47) rows.push(y);
    Tr.col = C.lime; fbx(Tr, f, -0.4, L + 0.4, -0.3, 0.45, -0.26, 0.1);
    curtain(Gg, f, 0, L, 0.45, 24.6, 0.05, { mw: 1.35, rows, md: 0.12, edge: 0.08 });
    Tr.col = C.white; bx(Tr, x - 0.3, x + 0.6, 24.6, 25.5, z0, z1);
    kit.collideBox(x + 0.2, (z0 + z1) / 2, 0.7, z1 - z0, 0, 25);
  }

  // ================================================================ B & C: penthouses, rooftop units, lab stacks
  function penthouse(x0, x1, z0, z1, top, louvreFaces) {
    bx(Bk, x0, x1, Y.roof, top - 0.5, z0, z1);
    const R = prepRing([[x0, z0], [x1, z0], [x1, z1], [x0, z1]]);
    attach(R.E, []);
    bands(R.E, top - 0.5, top - 0.05, 0.1, Tr, C.white, () => true);
    bands(R.E, top - 0.05, top + 0.08, 0.16, Tr, C.lime, () => true);
    Mt.col = K.roof; ext(Mt, kit.offset(R.r, -0.2), top - 0.2, top - 0.12);
    Mt.col = K.louvre;
    for (const [axis, c, a, b] of louvreFaces) {
      bx(Mt, axis === 'x' ? a : c - 0.04, axis === 'x' ? b : c + 0.04, Y.roof + 0.7, top - 1.1, axis === 'x' ? c - 0.04 : a, axis === 'x' ? c + 0.04 : b);
      for (let y = Y.roof + 0.85; y < top - 1.15; y += 0.3) bx(Mt, axis === 'x' ? a + 0.05 : c - 0.1, axis === 'x' ? b - 0.05 : c + 0.1, y, y + 0.06, axis === 'x' ? c - 0.1 : a + 0.05, axis === 'x' ? c + 0.1 : b - 0.05);
    }
    Mt.col = K.frame;
  }
  penthouse(226.0, 255.5, -97.0, -87.4, 26.6, [['x', -87.4, 230, 236], ['x', -87.4, 245, 251], ['x', -97.0, 238, 244], ['z', 255.5, -95, -89.5]]);
  penthouse(196.5, 213.0, -113.5, -91.5, 26.2, [['z', 196.5, -110, -104], ['z', 196.5, -100, -94], ['x', -91.5, 201, 207], ['z', 213.0, -108, -97]]);
  {
    Mt.col = K.unit;
    for (const [x, z, w, d, h] of [[252.5, -105.0, 5.0, 3.2, 1.8], [206.0, -88.5, 4.0, 2.4, 1.4], [222.5, -91.5, 3.0, 2.5, 1.2], [244.0, -89.0, 2.5, 2.5, 1.0]]) bx(Mt, x - w / 2, x + w / 2, Y.roof, Y.roof + h, z - d / 2, z + d / 2);
    // lab exhaust stacks on the penthouse roofs
    for (const [x, z, ytop] of [[232.0, -92.2, 31.0], [235.0, -92.2, 31.0], [238.0, -92.2, 31.0], [201.0, -102.5, 30.4], [204.0, -102.5, 30.4], [207.0, -102.5, 30.4]]) {
      const y0 = x < 220 ? 26.0 : 26.4;
      Mt.col = K.stack; cyl(Mt, 0.42, 0.5, ytop - y0, x, y0, z, 12, true); cyl(Mt, 0.48, 0.48, 0.18, x, ytop - 0.6, z, 12, true);
      Mt.col = K.dark; add(Mt, new THREE.CircleGeometry(0.4, 12).rotateX(-Math.PI / 2).translate(x, ytop - 0.05, z));
    }
    Mt.col = K.unit;
    for (const [x, z] of [[256.0, -108.5], [252.0, -101.0], [228.0, -101.0], [214.5, -86.5], [194.5, -98.0]]) { cyl(Mt, 0.45, 0.55, 1.0, x, Y.roof, z, 10); Mt.col = K.dark; cyl(Mt, 0.5, 0.5, 0.08, x, Y.roof + 1.0, z, 10); Mt.col = K.unit; }
  }

  // ================================================================ surroundings: hedges, trees, bike racks, benches
  function hedge(x0, x1, z0, z1, h = 1.0) {
    Tr.col = C.mulch; bx(Tr, x0 - 0.25, x1 + 0.25, -0.3, 0.05, z0 - 0.25, z1 + 0.25);
    const alongZ = z1 - z0 > x1 - x0, L = alongZ ? z1 - z0 : x1 - x0, n = Math.max(2, Math.round(L / 0.75));
    for (let i = 0; i <= n; i++) {
      const t = 0.3 + (L - 0.6) * i / n, j = Math.sin(i * 2.7) * 0.06;
      kit.shrub(alongZ ? (x0 + x1) / 2 + j : x0 + t, 0.04, alongZ ? z0 + t : (z0 + z1) / 2 + j, h - 0.05 + Math.sin(i * 1.9) * 0.06, 1.15, [0.86, 0.95, 0.85]);
    }
    kit.collideBox((x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0, 0, h);
    Tr.col = C.white;
  }
  hedge(266.9, 267.8, -51.5, 2.2);           // along the Goodwin front of A
  hedge(266.9, 267.8, -65.3, -52.4, 0.95);   // in front of the lobby box
  hedge(266.2, 267.1, -98.2, -81.0, 0.95);   // in front of B's towers
  hedge(233.0, 246.8, -100.6, -99.8, 0.85);  // B's courtyard front (clear of The Landing)
  hedge(243.0, 250.0, -50.6, -49.8, 0.8);    // the courtyard side of A's west stub
  // small ornamental trees on the street lawn, and a couple in the courtyards
  for (const [x, z, h] of [[269.6, -60.5, 4.8], [269.6, -40, 5.2], [269.6, -19, 5.0], [269.6, 1, 5.3], [269.0, -91.5, 4.6], [269.0, -104.0, 5.0]]) kit.tree(x, 0, z, h, 'orn');
  kit.tree(244.5, 0, -45.0, 8.5, 'locust');
  kit.tree(238.0, 0, -105.0, 9.0, 'locust');
  // bike racks: galvanised hoops along the passage walls
  Mt.col = K.rail;
  const hoops = (x0, z, n, axis = 'x') => {
    for (let i = 0; i < n; i++) {
      const c = x0 + i * 0.9, P = (a, y) => axis === 'x' ? [c, y, z + a] : [z + a, y, c];
      beam(Mt, P(-0.35, 0), P(-0.35, 0.72), 0.05, 0.05, axis === 'x' ? [1, 0, 0] : [0, 0, 1]);
      beam(Mt, P(0.35, 0), P(0.35, 0.72), 0.05, 0.05, axis === 'x' ? [1, 0, 0] : [0, 0, 1]);
      beam(Mt, P(-0.38, 0.75), P(0.38, 0.75), 0.05, 0.05, axis === 'x' ? [1, 0, 0] : [0, 0, 1]);
    }
    if (axis === 'x') kit.collideBox(x0 + (n - 1) * 0.45, z, (n - 1) * 0.9 + 0.2, 0.8, 0, 0.8);
  };
  hoops(243.0, -66.5, 8);
  hoops(203.5, -82.2, 6);
  // benches along the passage
  for (const x of [245.0, 226.0]) {
    Tr.col = C.conc; bx(Tr, x - 0.9, x - 0.6, -0.3, 0.42, -83.9, -83.3); bx(Tr, x + 0.6, x + 0.9, -0.3, 0.42, -83.9, -83.3);
    Mt.col = '#7a5a40'; bx(Mt, x - 1.0, x + 1.0, 0.42, 0.5, -84.0, -83.2);
    kit.collideBox(x, -83.6, 2.0, 0.8, 0, 0.5);
  }

  // ---------------------------------------------------------------- collision
  kit.collidePoly(GA.r, Y.sbCop);
  kit.collidePoly(PB.r, Y.cop1);

  // ---------------------------------------------------------------- materials and meshes
  const brick = kit.material({ color: '#ffffff', kind: 0, vertexColors: true });
  const trim = kit.material({ color: '#ffffff', kind: 2, rough: 0.8, vertexColors: true });
  const glass = kit.material({ color: '#1d262b', kind: 4 });
  const green = kit.material({ color: '#5a7770', kind: 4, rough: 0.1, metal: 0.35 });
  const metal = kit.material({ color: '#ffffff', kind: 5, rough: 0.5, metal: 0.4, vertexColors: true });
  const fin = (M) => {
    for (const [col, T] of Object.entries(M.t)) {
      if (!T.length) continue;
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(T, 3)); g.computeVertexNormals();
      if (M.vc) kit.tint(g, col);
      M.g.push(g);
    }
    for (const g of M.g) if (!g.attributes.normal) g.computeVertexNormals();
    return M.g;
  };
  const group = new THREE.Group();
  group.add(kit.merge(fin(Bk), brick), kit.merge(fin(Tr), trim), kit.merge(fin(Gl), glass), kit.merge(fin(Gg), green), kit.merge(fin(Mt), metal));
  return { object: group };
}
