// Japan House (1998, University of Illinois Arboretum) and its immediate gardens.
// A low, long single-storey hall: white stucco panels framed by dark-stained timber posts and beams, a deep
// irimoya (hip-and-gable) roof of dark grey-brown shingles with a flat pale soffit and dark fascia, a small gable
// at each end of the ridge. Front door (glass double doors between dark slatted screens) in the middle of the north
// gable end, where the footpath arrives. Large dark window bays face the Dry Garden on the east; an engawa veranda
// runs under the east eave. Around it: the karesansui Dry Garden (pale raked gravel, granite rocks with raked rings,
// clipped yew "mountain" mounds), the hexagonal Offerman Azumaya on the pond shore, stone lanterns, the tea garden
// gate with its board fence, a stone water basin, and clipped shrubs along the walls.
// Koi and the pond water are drawn by other systems; trees come from the engine.
export const meta = {
  name: 'Japan House',
  osm: ['w138260130'],
  flyover: { r: 40, h: 12, y: 3, a0: 2.0, center: [796, 1601] },
};

export function build(kit) {
  const { THREE } = kit;
  const R = [], W = [], P = [], G = []; // roof shingles + rocks, dark timber, pale (stucco/gravel/stone), clipped greenery

  // ---------------------------------------------------------------- deterministic random
  let seed = 1998;
  const rnd = () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

  // ---------------------------------------------------------------- building frame from the OSM outline
  const fp = kit.footprint('w138260130');
  const ring = fp ? fp.outer : [[801.3, 1618.6], [787.3, 1625.3], [775.0, 1600.1], [789.0, 1593.3]];
  let best = 0, ax = [0, 1];
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i], b = ring[(i + 1) % ring.length], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz);
    if (L > best) { best = L; ax = dz >= 0 ? [dx / L, dz / L] : [-dx / L, -dz / L]; } // long axis pointing south
  }
  const th = Math.atan2(-ax[1], ax[0]), cs = Math.cos(th), sn = Math.sin(th);
  // local frame: +x along the long axis (south-south-east), +z = west-south-west (tea garden), -z = dry garden side
  let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9, mx = 0, mz = 0;
  for (const [x, z] of ring) { mx += x / ring.length; mz += z / ring.length; }
  for (const [x, z] of ring) {
    const u = (x - mx) * cs - (z - mz) * sn, v = (x - mx) * sn + (z - mz) * cs;
    x0 = Math.min(x0, u); x1 = Math.max(x1, u); z0 = Math.min(z0, v); z1 = Math.max(z1, v);
  }
  const CX = mx + ((x0 + x1) / 2) * cs + ((z0 + z1) / 2) * sn, CZ = mz - ((x0 + x1) / 2) * sn + ((z0 + z1) / 2) * cs;
  const HL = (x1 - x0) / 2, HW = (z1 - z0) / 2;
  const MAT = new THREE.Matrix4().makeRotationY(th).setPosition(CX, 0, CZ);
  const toW = (x, z) => [CX + x * cs + z * sn, CZ - x * sn + z * cs];
  const T = (g) => g.applyMatrix4(MAT);                  // local building frame -> world
  const lbox = (arr, w, h, d, x, y, z, ry = 0) => arr.push(T(kit.box(w, h, d, x, y, z, ry)));

  // custom polygon (convex fan) with face normals; flips so the normal points along `out`
  function poly(arr, pts, out, local = true) {
    const pos = [];
    for (let i = 1; i < pts.length - 1; i++) pos.push(...pts[0], ...pts[i], ...pts[i + 1]);
    const a = new THREE.Vector3(...pts[0]), b = new THREE.Vector3(...pts[1]), c = new THREE.Vector3(...pts[2]);
    const n = b.clone().sub(a).cross(c.clone().sub(a));
    if (n.dot(new THREE.Vector3(...out)) < 0) for (let i = 0; i < pos.length; i += 9) for (let k = 0; k < 3; k++) { const t = pos[i + 3 + k]; pos[i + 3 + k] = pos[i + 6 + k]; pos[i + 6 + k] = t; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
    arr.push(local ? T(g) : g);
  }
  // a square-section bar between two points
  function bar(arr, p, q, w, h, local = true) {
    const a = new THREE.Vector3(...p), b = new THREE.Vector3(...q), d = b.clone().sub(a), L = d.length();
    const g = new THREE.BoxGeometry(w, h, L);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), d.normalize()));
    g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
    arr.push(local ? T(g) : g);
  }

  // ---------------------------------------------------------------- key dimensions (m)
  const FL = 0.38;            // floor / sill level
  const HEAD = 2.18;          // door-head beam (kamoi)
  const YT = 2.95;            // wall top = flat soffit level
  const WA = HL - 1.4, WB = HW - 1.4;   // wall half-length / half-width (eaves overhang ~1.4 m)
  const X = HL + 0.12, Z = HW + 0.12;   // eave edge
  const R0 = 3.12, K = 0.47;            // roof surface height at the fascia, pitch (rise/run)
  const YR = R0 + K * Z;                // ridge
  const XG = Math.min(X - 0.5, X - Z + 2.0);                // gable face of the irimoya
  const YG = R0 + K * (X - XG), ZG = Z - (X - XG);

  // ---------------------------------------------------------------- base, walls, timber frame
  P.push(T(kit.box(2 * WA + 0.1, FL, 2 * WB + 0.1, 0, 0, 0)));                    // plinth
  P.push(T(kit.box(2 * WA, YT - FL, 2 * WB, 0, FL, 0)));                         // stucco core
  // drip strip of pale gravel under the eaves
  for (const s of [-1, 1]) {
    lbox(P, 2 * X - 0.2, 0.05, Z - WB - 0.1, 0, 0, s * (WB + Z) / 2);
    lbox(P, X - WA - 0.1, 0.05, 2 * WB, s * (WA + X) / 2, 0, 0);
  }
  // horizontal beams on every face: sill, door head, wall plate
  const beamRing = (y, h, proud) => {
    lbox(W, 2 * WA + 2 * proud, h, 2 * WB + 2 * proud, 0, y, 0);
  };
  beamRing(FL, 0.14, 0.05); beamRing(HEAD, 0.14, 0.05); beamRing(YT - 0.24, 0.24, 0.07);

  // bays: P plain stucco, G glazed door bay, W high window, D entrance doors, L stucco behind a slatted screen
  const faces = [
    { pat: 'PPGGPGGGPGGPPG', len: 2 * WA, at: (t) => [t, -WB], n: [0, -1] },   // east, dry garden
    { pat: 'PWPPWPGGPPWPWP', len: 2 * WA, at: (t) => [t, WB], n: [0, 1] },     // west, tea garden
    { pat: 'PLLDLLP', len: 2 * WB, at: (t) => [-WA, t], n: [-1, 0] },          // north, entrance
    { pat: 'PWPGPWP', len: 2 * WB, at: (t) => [WA, t], n: [1, 0] },            // south
  ];
  const POST = 0.22;
  for (const f of faces) {
    const nb = f.pat.length, bw = f.len / nb;
    const along = f.n[0] === 0 ? 'x' : 'z';
    for (let i = 0; i <= nb; i++) {
      const t = -f.len / 2 + i * bw, [px, pz] = f.at(t);
      lbox(W, POST, YT - FL, POST, px + f.n[0] * 0.04, FL, pz + f.n[1] * 0.04);
    }
    for (let i = 0; i < nb; i++) {
      const c = f.pat[i], t = -f.len / 2 + (i + 0.5) * bw, [px, pz] = f.at(t);
      const w = bw - POST, ox = f.n[0] * 0.03, oz = f.n[1] * 0.03;
      const pane = (y0, y1, inset = 0.0) => along === 'x'
        ? lbox(W, w, y1 - y0, 0.04, px, y0, pz + oz - f.n[1] * inset)
        : lbox(W, 0.04, y1 - y0, w, px + ox - f.n[0] * inset, y0, pz);
      const rail = (y, h) => along === 'x' ? lbox(W, w, h, 0.08, px, y, pz + f.n[1] * 0.05) : lbox(W, 0.08, h, w, px + f.n[0] * 0.05, y, pz);
      const stile = (dt) => along === 'x' ? lbox(W, 0.07, HEAD - FL - 0.14, 0.08, px + dt, FL + 0.14, pz + f.n[1] * 0.05) : lbox(W, 0.08, HEAD - FL - 0.14, 0.07, px + f.n[0] * 0.05, FL + 0.14, pz + dt);
      if (c === 'G' || c === 'D') { pane(FL + 0.14, HEAD); stile(0); rail(FL + 0.14, 0.12); }
      if (c === 'W') { pane(1.25, HEAD); rail(1.18, 0.08); }
      if (c === 'L') {
        // free-standing screen of dark vertical slats just outside the wall
        const n = Math.round(bw / 0.11), y0 = FL, y1 = HEAD + 0.12, off = 0.32;
        for (let k = 0; k < n; k++) {
          const tt = t - bw / 2 + (k + 0.5) * bw / n;
          const [sx, sz] = f.at(tt);
          lbox(W, 0.045, y1 - y0, 0.06, sx + f.n[0] * off, y0, sz + f.n[1] * off, along === 'x' ? 0 : Math.PI / 2);
        }
        for (const yy of [y0 + 0.08, y1 - 0.06]) {
          const [sx, sz] = f.at(t);
          if (along === 'x') lbox(W, bw, 0.06, 0.05, sx, yy, sz + f.n[1] * (off - 0.06)); else lbox(W, 0.05, 0.06, bw, sx + f.n[0] * (off - 0.06), yy, sz);
        }
        const [ex, ez] = f.at(t + bw / 2);
        lbox(W, 0.1, y1 - y0 + 0.06, 0.1, ex + f.n[0] * off, y0, ez + f.n[1] * off);
      }
      if (c === 'D') { // door step stone and threshold board
        lbox(R, 1.6, FL - 0.02, 0.8, px + f.n[0] * 0.6, 0, pz + f.n[1] * 0.6);
      }
    }
  }

  // ---------------------------------------------------------------- engawa veranda under the east eave
  {
    const zi = -WB - 0.08, zo = -WB - 1.15, xs = -WA + 3.6, xe = WA + 0.3;
    lbox(W, xe - xs, 0.07, zi - zo, (xs + xe) / 2, FL - 0.07, (zi + zo) / 2);
    lbox(W, xe - xs, FL - 0.07, 0.05, (xs + xe) / 2, 0, zo + 0.12);              // skirt
    for (let x = xs + 0.1; x <= xe; x += 1.8) lbox(W, 0.12, FL, 0.12, x, 0, zo + 0.1);
    // low railing on the southern half
    const rs = 2.0;
    for (let x = rs; x <= xe + 0.01; x += 1.8) lbox(W, 0.09, 0.8, 0.09, x, FL, zo + 0.06);
    lbox(W, xe - rs, 0.07, 0.11, (rs + xe) / 2, FL + 0.8, zo + 0.06);
    lbox(W, xe - rs, 0.05, 0.05, (rs + xe) / 2, FL + 0.42, zo + 0.06);
    // shoe stones at the open steps
    for (const x of [-WA + 5.2, -2.0]) lbox(R, 0.9, 0.22, 0.55, x, 0, zo - 0.35);
  }

  // ---------------------------------------------------------------- roof: irimoya, flat soffit, dark fascia
  lbox(P, 2 * X, 0.05, 2 * Z, 0, YT, 0);                                       // soffit
  // fascia band round the eaves
  lbox(W, 2 * X + 0.1, 0.32, 0.1, 0, R0 - 0.3, -Z); lbox(W, 2 * X + 0.1, 0.32, 0.1, 0, R0 - 0.3, Z);
  lbox(W, 0.1, 0.32, 2 * Z, -X, R0 - 0.3, 0); lbox(W, 0.1, 0.32, 2 * Z, X, R0 - 0.3, 0);
  for (const s of [-1, 1]) {
    // long slopes (hexagon: eave, hip, gable rake, ridge)
    poly(R, [[-X, R0, s * Z], [X, R0, s * Z], [XG, YG, s * ZG], [XG, YR, 0], [-XG, YR, 0], [-XG, YG, s * ZG]], [0, 1, s]);
    // hip ends (trapezoid up to the base of the gable)
    poly(R, [[s * X, R0, -Z], [s * X, R0, Z], [s * XG, YG, ZG], [s * XG, YG, -ZG]], [s, 1, 0]);
    // gable face set back under the rakes, with a dark board and a pale band
    const xg = s * (XG - 0.3);
    poly(W, [[xg, YG, -ZG + 0.02], [xg, YG, ZG - 0.02], [xg, YR - 0.03, 0]], [s, 0, 0]);
    lbox(W, 0.32, 0.2, 2 * ZG - 0.3, s * (XG - 0.14), YG - 0.12, 0);               // gable sill board
    // barge boards along the rakes, hip caps
    for (const t of [-1, 1]) {
      bar(W, [s * (XG + 0.02), YG + 0.06, t * (ZG + 0.05)], [s * (XG + 0.02), YR + 0.06, 0], 0.12, 0.3);
      bar(R, [s * X, R0 + 0.08, t * Z], [s * XG, YG + 0.08, t * ZG], 0.32, 0.18);
    }
  }
  // ridge cap with raised end blocks
  lbox(R, 2 * XG + 0.5, 0.3, 0.42, 0, YR - 0.1, 0);
  lbox(R, 2 * XG + 0.2, 0.12, 0.3, 0, YR + 0.2, 0);
  for (const s of [-1, 1]) lbox(R, 0.3, 0.42, 0.5, s * (XG + 0.06), YR - 0.1, 0);

  // ---------------------------------------------------------------- flagstones up to the north door
  for (const [x, z, w, d, r] of [[-HL - 0.15, 0.15, 1.0, 0.75, 0.3], [-HL - 1.15, -0.2, 0.9, 0.7, -0.2], [-HL - 2.2, 0.1, 1.0, 0.8, 0.15]]) {
    R.push(T(new THREE.CylinderGeometry(0.5, 0.52, 0.08, 7).scale(w, 1, d).rotateY(r).translate(x, 0.04, z)));
  }

  // ================================================================ gardens (world coordinates)
  // vertex jitter keyed on position so the shared corners of a non-indexed polyhedron stay welded
  const jit = (x, y, z, o) => { const v = Math.sin(x * 12.9898 + y * 78.233 + z * 37.719 + o) * 43758.5453; return v - Math.floor(v); };
  const rock = (x, z, sx, sy, sz, sink = 0.25) => {
    const g = new THREE.IcosahedronGeometry(1, 0);
    const p = g.attributes.position, o = rnd() * 100;
    for (let i = 0; i < p.count; i++) { const k = 0.8 + 0.35 * jit(p.getX(i), p.getY(i), p.getZ(i), o); p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k); }
    g.computeVertexNormals();
    g.scale(sx, sy, sz).rotateY(rnd() * 6.28).translate(x, sy * (1 - sink), z);
    R.push(g);
  };
  const mound = (x, z, r, h, coll = true) => {
    const g = new THREE.IcosahedronGeometry(1, 2);
    const p = g.attributes.position, o = rnd() * 100;
    for (let i = 0; i < p.count; i++) { const k = 0.93 + 0.12 * jit(p.getX(i), p.getY(i), p.getZ(i), o); p.setXYZ(i, p.getX(i) * k, Math.max(-0.35, p.getY(i)) * k, p.getZ(i) * k); }
    const nm = g.attributes.normal;                      // soft, clipped-hedge shading: radial normals
    for (let i = 0; i < p.count; i++) { const l = Math.hypot(p.getX(i), p.getY(i), p.getZ(i)) || 1; nm.setXYZ(i, p.getX(i) / l, p.getY(i) / l, p.getZ(i) / l); }
    g.scale(r, h / 1.3, r * (0.85 + 0.2 * rnd())).rotateY(rnd() * 6.28).translate(x, h * 0.27, z);
    G.push(g);
    if (coll) kit.collideCircle(x, z, r * 0.8, h);
  };
  const ringRake = (x, z, r) => P.push(new THREE.TorusGeometry(r, 0.035, 3, Math.max(16, Math.round(r * 14))).rotateX(Math.PI / 2).scale(1, 0.6, 1).translate(x, 0.075, z));

  // ---------------------------------------------------------------- Dry Garden (karesansui), east of the house
  const DRY = [[796.2, 1597.0], [796.9, 1595.4], [801.2, 1595.0], [805.5, 1596.6], [809.1, 1600.2], [810.2, 1608.0],
    [808.4, 1611.4], [806.0, 1612.6], [800.0, 1610.3], [798.6, 1608.1], [799.2, 1602.9]];
  P.push(kit.extrude(kit.offset(DRY, -0.5), 0.0, 0.06));
  // the big California granite with its companions, two more groups, a clipped island; raked rings round each
  const groups = [
    { c: [803.1, 1600.6], rings: [1.2, 1.5, 1.8, 2.1], rocks: [[803.0, 1600.5, 0.75, 0.95, 0.6], [804.0, 1601.2, 0.42, 0.42, 0.38], [802.3, 1599.8, 0.32, 0.28, 0.3]] },
    { c: [806.8, 1607.2], rings: [0.95, 1.25, 1.55], rocks: [[806.6, 1607.3, 0.58, 0.55, 0.5], [807.4, 1606.7, 0.35, 0.32, 0.3]] },
    { c: [801.2, 1606.8], rings: [0.8, 1.1, 1.4], rocks: [[801.2, 1606.8, 0.45, 0.42, 0.4]] },
    { c: [805.7, 1603.9], rings: [1.35, 1.65], rocks: [[806.4, 1603.3, 0.3, 0.25, 0.28]] },
  ];
  for (const g of groups) {
    for (const [x, z, sx, sy, sz] of g.rocks) rock(x, z, sx, sy, sz);
    for (const r of g.rings) ringRake(g.c[0], g.c[1], r);
    kit.collideCircle(g.rocks[0][0], g.rocks[0][1], g.rocks[0][2] + 0.15, 1.0);
  }
  mound(805.7, 1603.9, 0.95, 0.75);
  // straight raked furrows parallel to the house, clipped to the gravel and stopped short of the ring sets
  {
    const gr = kit.offset(DRY, -0.75), dx = ax[0], dz = ax[1], nx = -dz, nz = dx;
    let s0 = 1e9, s1 = -1e9;
    for (const [x, z] of gr) { const s = x * nx + z * nz; s0 = Math.min(s0, s); s1 = Math.max(s1, s); }
    for (let s = s0 + 0.12; s < s1; s += 0.24) {
      const ts = [];
      for (let i = 0; i < gr.length; i++) {
        const a = gr[i], b = gr[(i + 1) % gr.length], sa = a[0] * nx + a[1] * nz - s, sb = b[0] * nx + b[1] * nz - s;
        if ((sa > 0) !== (sb > 0)) { const k = sa / (sa - sb), x = a[0] + (b[0] - a[0]) * k, z = a[1] + (b[1] - a[1]) * k; ts.push(x * dx + z * dz); }
      }
      ts.sort((p, q) => p - q);
      const ox = nx * s, oz = nz * s;
      for (let i = 0; i + 1 < ts.length; i += 2) {
        let segs = [[ts[i], ts[i + 1]]];
        for (const g of groups) {
          const R2 = g.rings[g.rings.length - 1] + 0.22, cs2 = g.c[0] * nx + g.c[1] * nz - s, ct = g.c[0] * dx + g.c[1] * dz;
          if (Math.abs(cs2) >= R2) continue;
          const h = Math.sqrt(R2 * R2 - cs2 * cs2), out = [];
          for (const [u0, u1] of segs) { if (u1 <= ct - h || u0 >= ct + h) out.push([u0, u1]); else { if (u0 < ct - h) out.push([u0, ct - h]); if (u1 > ct + h) out.push([ct + h, u1]); } }
          segs = out;
        }
        for (const [u0, u1] of segs) if (u1 - u0 > 0.25) bar(P, [ox + dx * u0, 0.075, oz + dz * u0], [ox + dx * u1, 0.075, oz + dz * u1], 0.06, 0.03, false);
      }
    }
  }
  // yew "mountains" and bayberry "clouds" behind the gravel
  for (const [x, z, r, h] of [
    [811.2, 1599.0, 1.3, 1.1], [812.4, 1601.3, 1.5, 1.3], [811.5, 1603.6, 1.2, 1.0], [812.8, 1605.8, 1.5, 1.4],
    [811.3, 1608.6, 1.3, 1.1], [810.0, 1611.0, 1.1, 0.9], [813.9, 1603.4, 1.2, 1.5], [814.1, 1607.8, 1.1, 1.2],
    [814.6, 1600.2, 1.4, 1.8], [814.3, 1605.2, 1.2, 1.8], [800.2, 1593.6, 1.0, 0.8], [803.5, 1594.0, 1.1, 0.9],
    [807.2, 1595.6, 1.2, 1.0], [809.4, 1597.5, 1.1, 0.9], [809.8, 1602.2, 1.0, 0.9], [810.3, 1605.3, 1.1, 1.0],
    [809.6, 1608.2, 0.9, 0.8], [813.0, 1609.9, 1.0, 1.0], [815.6, 1602.6, 1.0, 1.4],
  ]) mound(x, z, r, h);

  // ---------------------------------------------------------------- clipped shrubs along the house
  for (const [x, z, r, h] of [
    [-HL - 1.0, -2.7, 0.85, 1.0], [-HL - 1.0, 2.7, 0.85, 1.0], [-HL - 0.9, -5.6, 1.0, 1.3], [-HL - 0.6, 5.3, 0.9, 1.3],
    [-10, HW + 1.1, 1.0, 1.2], [-6.2, HW + 1.0, 0.8, 0.9], [-1.6, HW + 1.1, 1.1, 1.4], [3.0, HW + 1.0, 0.8, 0.9],
    [7.6, HW + 1.1, 1.0, 1.3], [11.0, HW + 1.0, 0.8, 1.0],
    [-11.0, -HW - 1.0, 0.9, 1.1], [-7.0, -HW - 0.9, 0.8, 0.9], [-3.6, -HW - 0.9, 0.75, 0.8],
  ]) { const [wx, wz] = toW(x, z); mound(wx, wz, r, h); }

  // ---------------------------------------------------------------- stone lanterns
  // kasuga-style: hex base, round shaft, hex platform, fire box, wide hex roof, jewel finial
  function lantern(x, z, s = 1) {
    const add = (g) => P.push(g.scale(s, s, s).translate(x, 0, z));
    add(kit.cyl(0.4, 0.44, 0.2, 0, 0, 0, 6));
    add(kit.cyl(0.24, 0.3, 0.12, 0, 0.2, 0, 6));
    add(kit.cyl(0.12, 0.14, 0.85, 0, 0.32, 0, 8));
    add(kit.cyl(0.36, 0.22, 0.18, 0, 1.17, 0, 6));
    add(kit.cyl(0.25, 0.25, 0.4, 0, 1.35, 0, 6));
    add(kit.cyl(0.05, 0.6, 0.32, 0, 1.75, 0, 6));
    add(kit.cyl(0.1, 0.1, 0.1, 0, 2.06, 0, 6));
    add(new THREE.SphereGeometry(0.11, 8, 6).scale(1, 1.25, 1).translate(0, 2.25, 0));
    for (let k = 0; k < 2; k++) { // light openings
      const g = new THREE.BoxGeometry(0.2, 0.22, 0.52).rotateY(k * Math.PI / 3 + Math.PI / 6).translate(0, 1.55, 0);
      W.push(g.scale(s, s, s).translate(x, 0, z));
    }
    kit.collideCircle(x, z, 0.45 * s, 2.3 * s);
  }
  // yukimi (snow-viewing) lantern: three splayed legs and a broad low roof, set by the water
  function yukimi(x, z, s = 1) {
    const add = (g) => P.push(g.scale(s, s, s).translate(x, 0, z));
    for (let k = 0; k < 3; k++) {
      const a = k * 2.094, g = new THREE.CylinderGeometry(0.06, 0.08, 0.62, 6).translate(0, 0.31, 0).rotateZ(0.32).rotateY(a);
      g.translate(Math.cos(a) * 0.35, 0, -Math.sin(a) * 0.35); add(g);
    }
    add(kit.cyl(0.42, 0.42, 0.08, 0, 0.58, 0, 6));
    add(kit.cyl(0.24, 0.24, 0.32, 0, 0.66, 0, 6));
    add(kit.cyl(0.08, 0.85, 0.3, 0, 0.98, 0, 6));
    add(new THREE.SphereGeometry(0.1, 8, 6).translate(0, 1.33, 0));
    W.push(new THREE.BoxGeometry(0.18, 0.18, 0.5).translate(0, 0.82, 0).scale(s, s, s).translate(x, 0, z));
    kit.collideCircle(x, z, 0.8 * s, 1.3 * s);
  }
  lantern(784.2, 1590.0, 1.0);           // by the entrance walk (seen from the pond side)
  lantern(822.4, 1594.4, 1.15);          // tall lantern east of the azumaya
  yukimi(800.6, 1577.4, 1.0);            // on the pond shore
  rock(799.6, 1577.9, 0.45, 0.3, 0.4);

  // ---------------------------------------------------------------- Offerman Azumaya on the pond shore
  {
    const ax0 = 816.2, az0 = 1586.8, rp = 1.65, ry = 0.3;
    const pts = [];
    for (let k = 0; k < 6; k++) { const a = ry + k * Math.PI / 3; pts.push([ax0 + Math.cos(a) * rp, az0 + Math.sin(a) * rp]); }
    for (const [x, z] of pts) { W.push(kit.box(0.17, 2.32, 0.17, x, 0.08, z)); kit.collideCircle(x, z, 0.15, 2.4); }
    for (let k = 0; k < 6; k++) {
      const a = pts[k], b = pts[(k + 1) % 6];
      bar(W, [a[0], 2.32, a[1]], [b[0], 2.32, b[1]], 0.14, 0.2, false);
      // brackets
      const mxp = ax0 + (a[0] - ax0) * 0.75, mzp = az0 + (a[1] - az0) * 0.75;
      bar(W, [a[0], 1.95, a[1]], [mxp, 2.3, mzp], 0.08, 0.08, false);
    }
    const geoRot = (g) => g.rotateY(-ry + Math.PI / 6);
    P.push(geoRot(new THREE.CylinderGeometry(2.7, 2.75, 0.08, 6)).translate(ax0, 0.04, az0));           // concrete pad
    W.push(geoRot(new THREE.CylinderGeometry(2.45, 2.45, 0.2, 6, 1, true)).translate(ax0, 2.52, az0));   // fascia
    W.push(geoRot(new THREE.CylinderGeometry(2.42, 2.42, 0.04, 6)).translate(ax0, 2.44, az0));           // ceiling
    R.push(geoRot(new THREE.ConeGeometry(2.55, 1.3, 6, 1, true)).translate(ax0, 2.62 + 0.65, az0));      // shingle roof
    R.push(kit.cyl(0.1, 0.16, 0.25, ax0, 3.85, az0, 6));
    W.push(new THREE.SphereGeometry(0.11, 8, 6).translate(ax0, 4.15, az0));
    // round stone table and stools
    R.push(kit.cyl(0.42, 0.45, 0.08, ax0, 0.62, az0, 9)); R.push(kit.cyl(0.18, 0.24, 0.55, ax0, 0.08, az0, 7));
    for (const a of [0.9, 2.6, 4.4]) R.push(kit.cyl(0.18, 0.2, 0.42, ax0 + Math.cos(a) * 0.85, 0.08, az0 + Math.sin(a) * 0.85, 7));
    kit.collideCircle(ax0, az0, 0.5, 0.8);
    // the rough stone pillar on the path side
    R.push(new THREE.CylinderGeometry(0.22, 0.3, 1.3, 5).rotateY(0.4).translate(814.4, 0.65, 1589.7));
    kit.collideCircle(814.4, 1589.7, 0.35, 1.5);
  }

  // ---------------------------------------------------------------- tea garden gate (roji-mon) and board fence
  {
    const gx = 776.5, gz = 1596.06;
    const u = [-0.870, 0.492], p = [0.492, 0.870];       // path direction, fence direction
    const ry = Math.atan2(-p[1], p[0]);                   // local x of boxes runs along the fence
    const at = (t, s = 0) => [gx + p[0] * t + u[0] * s, gz + p[1] * t + u[1] * s];
    for (const t of [-0.9, 0.9]) { const [x, z] = at(t); W.push(kit.box(0.15, 2.35, 0.15, x, 0, z, ry)); kit.collideCircle(x, z, 0.12, 2.4); }
    { const [x, z] = at(0); W.push(kit.box(2.3, 0.14, 0.16, x, 2.18, z, ry)); W.push(kit.box(2.0, 0.08, 0.1, x, 1.92, z, ry)); }
    // small gabled roof: two slopes along the fence line, ridge across the path direction
    for (const s of [-1, 1]) {
      const [x, z] = at(0, s * 0.42);
      R.push(new THREE.BoxGeometry(2.7, 0.07, 1.0).rotateX(s * 0.42).rotateY(ry).translate(x, 2.48, z));
    }
    { const [x, z] = at(0); R.push(kit.box(2.75, 0.1, 0.16, x, 2.62, z, ry)); }
    // fences: posts, boards, a little capping roof
    for (const [t0, t1] of [[-3.1, -0.9], [0.9, 2.3]]) {
      const L = t1 - t0, [cx, cz] = at((t0 + t1) / 2);
      const nbd = Math.round(L / 0.17);
      for (let k = 0; k < nbd; k++) { const [x, z] = at(t0 + (k + 0.5) * L / nbd); W.push(kit.box(L / nbd - 0.035, 1.3 + 0.05 * ((k * 7) % 3), 0.035, x, 0.05, z, ry)); }
      for (const yy of [0.35, 1.1]) W.push(kit.box(L, 0.07, 0.05, cx + u[0] * 0.04, yy, cz + u[1] * 0.04, ry));
      W.push(kit.box(L + 0.1, 0.06, 0.3, cx, 1.44, cz, ry));
      R.push(kit.box(L + 0.2, 0.05, 0.4, cx, 1.5, cz, ry));
      for (let t = t0; t <= t1 + 0.01; t += L / Math.max(1, Math.round(L / 1.4))) { const [x, z] = at(t); W.push(kit.box(0.11, 1.48, 0.11, x, 0, z, ry)); }
      kit.collideBox(cx, cz, L, 0.25, Math.atan2(p[1], p[0]), 1.6);
    }
    // stepping stone through the gate
    { const [x, z] = at(0, 0.3); R.push(new THREE.CylinderGeometry(0.5, 0.5, 0.08, 8).scale(1.2, 1, 0.8).translate(x, 0.04, z)); }
  }
  // stone water basin (tsukubai) with a small lantern in the tea garden, west of the house
  {
    const [bx, bz] = toW(2.0, HW + 3.0);
    R.push(kit.cyl(0.42, 0.36, 0.5, bx, 0, bz, 9));
    W.push(kit.cyl(0.26, 0.26, 0.02, bx, 0.49, bz, 9));               // dark water surface
    rock(bx + 0.7, bz + 0.35, 0.35, 0.25, 0.3); rock(bx - 0.65, bz + 0.45, 0.3, 0.2, 0.28); rock(bx + 0.1, bz - 0.75, 0.42, 0.12, 0.35, 0.3);
    kit.collideCircle(bx, bz, 0.5, 0.6);
    const [lx, lz] = toW(0.6, HW + 3.4);
    lantern(lx, lz, 0.62);
  }

  // ---------------------------------------------------------------- materials and meshes
  const roofM = kit.material({ color: '#66615b', kind: 6, rough: 0.92 });
  const woodM = kit.material({ color: '#33261d', kind: 2, rough: 0.7 });
  const paleM = kit.material({ color: '#e4dfd4', kind: 2, rough: 0.9 });
  const greenM = kit.material({ color: '#37541f', top: '#50702e', kind: 2, y0: 0, y1: 1.8, rough: 0.95 });
  const group = new THREE.Group();
  group.add(kit.merge(R, roofM), kit.merge(W, woodM), kit.merge(P, paleM), kit.merge(G, greenM));
  return { object: group };
}
