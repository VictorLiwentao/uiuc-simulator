// Thomas M. Siebel Center for Computer Science (Bohlin Cywinski Jackson, design architect, with LZT Associates /
// Larson & Darby; 2001-2004). An L-plan "geode": the street faces (Springfield Ave to the south, Goodwin Ave to
// the east, the west side) are traditional: a light precast/limestone ground storey, two storeys of red-brown brick
// with punched windows and stone watercourses, a top-floor glass ribbon and a low hipped standing-seam metal roof
// with deep eaves. The inner courtyard (open to the north, toward NCSA) is crystalline: glass curtain walls with
// sunshade fins over a ground-floor colonnade, a curved verdigris-copper drum rising above the roof, faceted
// (sawtooth) glass bays framed in limestone above a brick plinth with an outdoor stair, a galvanised-steel pergola
// leading to the courtyard entrance, and two slender limestone towers with glass lanterns and flared "hat" roofs.
export const meta = {
  name: 'Siebel Center for Computer Science',
  osm: ['w138519998'],
  flyover: { r: 88, h: 32, y: 11, a0: Math.PI - 0.8, center: [208, -742] },
};

export function build(kit) {
  const { THREE } = kit;
  const fp = kit.footprint('w138519998');
  const group = new THREE.Group();
  if (!fp) return { object: group };
  const R = fp.outer, N = R.length;
  const B = [], S = [], G = [], M = [], C = []; // brick, stone/light metal, glass, dark roof metal, copper

  // ---------------------------------------------------------------- levels (m)
  const BASE1 = 4.4, F3 = 8.5, F4 = 12.6, EAVE = 16.3, SLAB = 16.6;
  const REV = 0.25;                                   // window reveal: glass core sits this far inside the face

  // ---------------------------------------------------------------- edge helpers
  let A2 = 0; for (let i = 0; i < N; i++) { const a = R[i], b = R[(i + 1) % N]; A2 += a[0] * b[1] - b[0] * a[1]; }
  const sg = A2 > 0 ? 1 : -1;
  const vtx = (x, z) => { let bi = 0, bd = 1e9; R.forEach((p, i) => { const d = Math.hypot(p[0] - x, p[1] - z); if (d < bd) { bd = d; bi = i; } }); return bi; };
  const edge = (i) => {
    const a = R[i], b = R[(i + 1) % N], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const t = [(b[0] - a[0]) / L, (b[1] - a[1]) / L];
    return { a, b, L, t, n: [t[1] * sg, -t[0] * sg], ry: Math.atan2(-t[1], t[0]) };
  };
  const E = (x, z) => edge(vtx(x, z));
  const at = (e, u, o) => [e.a[0] + e.t[0] * u + e.n[0] * o, e.a[1] + e.t[1] * u + e.n[1] * o];
  // box on a facade: along the edge u0..u1, height y0..y1, normal offset o0..o1 (+ = outward)
  const fbox = (e, u0, u1, y0, y1, o0, o1, list) => {
    if (u1 - u0 < 0.01 || y1 - y0 < 0.01) return;
    const [x, z] = at(e, (u0 + u1) / 2, (o0 + o1) / 2);
    list.push(kit.box(u1 - u0, y1 - y0, o1 - o0, x, y0, z, e.ry));
  };
  // cylinder between two 3D points
  const up = new THREE.Vector3(0, 1, 0);
  const rod = (p0, p1, r, list, seg = 6) => {
    const a = new THREE.Vector3(...p0), b = new THREE.Vector3(...p1), d = b.clone().sub(a), L = d.length();
    const g = new THREE.CylinderGeometry(r, r, L, seg, 1, true);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(up, d.normalize()));
    g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2); list.push(g);
  };
  // generic prism from a bottom quad and top quad (each 4 [x,y,z], same winding) -> sides + caps
  const loft = (bot, top, list) => {
    const pos = [];
    const tri = (p, q, r) => pos.push(...p, ...q, ...r);
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; tri(bot[i], bot[j], top[j]); tri(bot[i], top[j], top[i]); }
    tri(top[0], top[1], top[2]); tri(top[0], top[2], top[3]);
    tri(bot[0], bot[2], bot[1]); tri(bot[0], bot[3], bot[2]);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    fixWinding(g); list.push(g);
  };
  // make every triangle face away from the geometry centre (convex pieces only), then flat normals
  function fixWinding(g) {
    const p = g.attributes.position.array; let cx = 0, cy = 0, cz = 0; const n = p.length / 3;
    for (let i = 0; i < p.length; i += 3) { cx += p[i]; cy += p[i + 1]; cz += p[i + 2]; } cx /= n; cy /= n; cz /= n;
    for (let i = 0; i < p.length; i += 9) {
      const ax = p[i], ay = p[i + 1], az = p[i + 2];
      const ux = p[i + 3] - ax, uy = p[i + 4] - ay, uz = p[i + 5] - az, vx = p[i + 6] - ax, vy = p[i + 7] - ay, vz = p[i + 8] - az;
      const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      const mx = (ax + p[i + 3] + p[i + 6]) / 3 - cx, my = (ay + p[i + 4] + p[i + 7]) / 3 - cy, mz = (az + p[i + 5] + p[i + 8]) / 3 - cz;
      if (nx * mx + ny * my + nz * mz < 0) for (let k = 0; k < 3; k++) { const t = p[i + 3 + k]; p[i + 3 + k] = p[i + 6 + k]; p[i + 6 + k] = t; }
    }
    g.computeVertexNormals();
  }

  // ---------------------------------------------------------------- glass core (seen through every opening)
  G.push(kit.extrude(kit.offset(R, -REV), 0, EAVE));

  // ---------------------------------------------------------------- street facade: stone base, brick, glass ribbon
  // windows on a ~3.4 m bay rhythm; doors replace ground-floor windows at the given u positions
  function street(e, { u0 = 0, u1 = e.L, doors = [] } = {}) {
    const L = u1 - u0, nW = Math.max(doors.length ? 1 : 0, Math.floor((L - 1.0) / 3.4)), WW = 1.35, DW = 2.6, DH = 3.3;
    const floors = [
      { y0: 0, y1: BASE1, w0: 0.95, w1: 3.55, list: S },
      { y0: BASE1, y1: F3, w0: 5.35, w1: 7.65, list: B },
      { y0: F3, y1: F4, w0: 9.45, w1: 11.75, list: B },
    ];
    const ws = []; for (let k = 0; k < nW; k++) ws.push(u0 + (k + 0.5) * L / nW);
    const isDoor = ws.map(u => doors.some(d => Math.abs(d - u) < 1.75));
    const o0 = -REV - 0.05, o1 = 0.02;
    for (const [fi, f] of floors.entries()) {
      if (!nW) { fbox(e, u0, u1, f.y0, f.y1, o0, o1, f.list); continue; }
      fbox(e, u0, u1, f.w1, f.y1, o0, o1, f.list);                          // head strip
      let prev = u0;
      for (const [k, u] of ws.entries()) {
        const door = fi === 0 && isDoor[k], w = door ? DW : WW;
        fbox(e, prev, u - w / 2, f.y0, f.w1, o0, o1, f.list);              // pier + sill strip segment
        if (door) fbox(e, u - w / 2, u + w / 2, DH, f.w1, o0, o1, f.list);  // over the door
        else fbox(e, u - w / 2, u + w / 2, f.y0, f.w0, o0, o1, f.list);    // under the window
        prev = u + w / 2;
        if (door) {                                                         // stone surround, bronze frame, canopy
          fbox(e, u - w / 2 - 0.4, u - w / 2, 0, DH + 0.45, 0, 0.15, S);
          fbox(e, u + w / 2, u + w / 2 + 0.4, 0, DH + 0.45, 0, 0.15, S);
          fbox(e, u - w / 2, u + w / 2, DH, DH + 0.45, 0, 0.15, S);
          for (const d of [-w / 2 + 0.05, -0.43, 0.43, w / 2 - 0.05]) fbox(e, u + d - 0.05, u + d + 0.05, 0, DH, -REV - 0.02, -REV + 0.08, M);
          fbox(e, u - w / 2, u + w / 2, 2.5, 2.58, -REV - 0.02, -REV + 0.08, M);
          fbox(e, u - 1.9, u + 1.9, DH + 0.45, DH + 0.65, 0.0, 1.6, M);
        } else if (fi > 0) {
          fbox(e, u - w / 2 - 0.12, u + w / 2 + 0.12, f.w0 - 0.12, f.w0, -0.05, 0.1, S);   // stone sill
        }
      }
      fbox(e, prev, u1, f.y0, f.w1, o0, o1, f.list);
    }
    // watercourses
    fbox(e, u0, u1, BASE1 - 0.15, BASE1 + 0.15, -0.05, 0.1, S);
    fbox(e, u0, u1, F4 - 0.05, F4 + 0.45, -0.05, 0.14, S);
    // top-floor glass ribbon: slim mullions and a head band under the eave
    const nm = Math.max(1, Math.round(L / 2.1));
    for (let k = 0; k <= nm; k++) {
      const u = u0 + k * L / nm, w = (k === 0 || k === nm) ? 0.35 : 0.08;
      fbox(e, Math.max(u0, u - w / 2), Math.min(u1, u + w / 2), F4 + 0.45, EAVE, -REV - 0.02, -REV + 0.12, S);
    }
    fbox(e, u0, u1, 14.5, 14.58, -REV, -REV + 0.06, S);
    fbox(e, u0, u1, EAVE - 0.35, EAVE, -REV - 0.05, 0.02, S);
  }

  // ---------------------------------------------------------------- courtyard curtain wall
  function curtain(e, { u0 = 0, u1 = e.L, y0 = 0, y1 = EAVE, fins = true, colonnade = false } = {}) {
    const L = u1 - u0, nm = Math.max(1, Math.round(L / 1.5));
    for (let k = 0; k <= nm; k++) {
      const u = u0 + k * L / nm, w = (k === 0 || k === nm) ? 0.3 : 0.09;
      fbox(e, Math.max(u0, u - w / 2), Math.min(u1, u + w / 2), y0, y1, -REV - 0.02, -0.05, S);
    }
    for (const y of [BASE1, F3, F4]) if (y > y0 && y < y1) fbox(e, u0, u1, y - 0.35, y + 0.45, -REV - 0.02, -0.02, S);
    if (y0 < 0.1) fbox(e, u0, u1, 0, 0.35, -REV - 0.02, 0.02, S);
    fbox(e, u0, u1, y1 - 0.4, y1, -REV - 0.02, 0.02, S);
    if (fins) for (const y of [7.6, 11.7, 15.6]) if (y > y0 && y < y1) {
      fbox(e, u0, u1, y, y + 0.06, -0.05, 0.75, S);
      fbox(e, u0, u1, y - 0.42, y - 0.36, 0.1, 0.7, S);
    }
    if (colonnade) {
      fbox(e, u0, u1, BASE1 - 0.1, BASE1 + 0.5, -0.05, 2.7, S);           // projecting floor edge over the colonnade
      const nc = Math.max(1, Math.round(L / 4.6));
      for (let k = 0; k <= nc; k++) {
        const u = u0 + 0.6 + k * (L - 1.2) / nc, [x, z] = at(e, u, 2.25);
        S.push(kit.cyl(0.26, 0.26, BASE1 - 0.1, x, 0, z, 10, true));
        S.push(kit.cyl(0.36, 0.36, 0.12, x, 0, z, 10));
        kit.collideCircle(x, z, 0.35, 4.5);
      }
    }
  }
  const solid = (e, list = S, y1 = EAVE) => fbox(e, 0, e.L, 0, y1, -REV - 0.05, 0.03, list);

  // ---------------------------------------------------------------- assign facades (edges found by start vertex)
  const STREET = [[241.4, -702.3], [205.5, -700.9], [182.8, -700.6], [161.8, -701.3], [161.6, -706.0], [147.9, -770.4],
    [166.3, -770.7], [166.4, -767.4], [177.7, -751.1], [244.0, -746.9], [249.6, -746.9], [249.6, -751.7], [253.0, -751.8],
    [253.1, -735.2], [257.8, -731.8], [251.1, -730.2], [251.0, -726.7], [253.4, -726.7], [253.7, -707.8], [245.1, -707.6]];
  for (const [x, z] of STREET) street(E(x, z));
  street(E(148.3, -705.6), { doors: [10.4] });                             // west face, Mathews-side entrance
  street(E(256.7, -736.0), { doors: [2.15] });                             // Goodwin Ave entrance bay
  for (const [x, z] of [[187.6, -726.9], [200.7, -732.2], [174.9, -773.5], [179.4, -750.7], [217.9, -740.3]]) solid(E(x, z));
  curtain(E(182.3, -772.7));                                               // west-wing glass bay (faces the courtyard)
  curtain(E(177.9, -726.8), { colonnade: true });                          // inner face of the south range
  curtain(E(187.5, -728.1), { colonnade: true });
  curtain(E(218.9, -734.4)); curtain(E(216.3, -740.1));
  { const e = E(244.8, -705.7); curtain(e, { fins: false });               // glazed corner entrance (Springfield & Goodwin)
    fbox(e, -0.6, e.L + 0.6, 3.6, 3.9, 0, 2.2, M); }

  // ---------------------------------------------------------------- copper drum over the courtyard face of the south range
  {
    const e = E(201.6, -729.2), bulge = 4.2, back = 6.0;
    curtain(e, { colonnade: true, y1: 14.2 });
    const chord = e.L, Rr = (chord * chord / 4 + bulge * bulge) / (2 * bulge), arc = [];
    const half = Math.asin((chord / 2) / Rr), cU = chord / 2, cO = bulge - Rr;      // circle centre in (u, o)
    for (let i = 0; i <= 14; i++) { const th = -half + (2 * half * i) / 14; arc.push([cU + Rr * Math.sin(th), cO + Rr * Math.cos(th)]); }
    const plan = (grow) => {
      const pts = arc.map(([u, o]) => { const th = Math.atan2(u - cU, o - cO); return at(e, u + Math.sin(th) * grow, o + Math.cos(th) * grow); });
      return [...pts, at(e, chord + grow, -back), at(e, -grow, -back)];
    };
    const ring = plan(0); if (sg < 0) ring.reverse();
    const ringT = plan(0.45); if (sg < 0) ringT.reverse();
    S.push(kit.extrude(ringT, 14.15, 14.5));                               // terrace slab
    C.push(kit.extrude(ring, 14.5, 22.4));
    C.push(kit.extrude(plan(0.12).slice(), 22.4, 22.65));
    // vertical slot windows scattered over the curve
    for (const [k, y0, h] of [[2, 15.6, 3.2], [4, 17.4, 2.4], [5, 15.2, 1.8], [7, 16.4, 3.6], [9, 18.6, 2.2], [10, 15.4, 2.0], [12, 16.8, 3.0]]) {
      const [u, o] = arc[k], th = Math.atan2(u - cU, o - cO), [x, z] = at(e, u + Math.sin(th) * 0.04, o + Math.cos(th) * 0.04);
      const ang = Math.atan2(-(e.t[1] * Math.cos(th) - e.n[1] * Math.sin(th)), e.t[0] * Math.cos(th) - e.n[0] * Math.sin(th));
      G.push(kit.box(0.32, h, 0.08, x, y0, z, ang));
    }
    // dark metal reveal where the drum meets the curtain wall
    for (const u of [-0.25, chord + 0.25]) fbox(e, u - 0.25, u + 0.25, 12.6, 22.4, -1.0, 0.4, M);
  }

  // ---------------------------------------------------------------- angled north-east block: plinth, stair, sawtooth bays, pergola
  const eA = E(214.5, -745.8);                     // the NW-facing courtyard face (26.7 m)
  const TW = 7.3, UT = eA.L - TW + 1.4;            // tower occupies the north-east end
  {
    const e = eA, DOOR0 = 14.6, DOOR1 = 18.4;
    // brick ground storey with the courtyard entrance
    fbox(e, 0, DOOR0, 0, 5.2, -REV - 0.4, 0.02, B);
    fbox(e, DOOR1, UT, 0, 5.2, -REV - 0.4, 0.02, B);
    fbox(e, DOOR0, DOOR1, 3.4, 5.2, -REV - 0.4, 0.02, B);
    for (const u of [DOOR0 + 0.06, 15.9, 17.1, DOOR1 - 0.06]) fbox(e, u - 0.07, u + 0.07, 0, 3.4, -REV - 0.12, -REV + 0.04, M);
    fbox(e, DOOR0, DOOR1, 2.9, 3.0, -REV - 0.12, -REV + 0.04, M);
    fbox(e, DOOR0, DOOR1, 3.3, 3.4, -REV - 0.12, -REV + 0.04, M);
    // brick plinth with a terrace on top, and the outdoor stair that climbs along it toward the entrance
    const P1 = 13.6, PO = 2.0, SO = 3.6;
    fbox(e, 0, P1, 0, 5.2, -0.1, PO, B);
    fbox(e, -0.1, P1 + 0.1, 5.2, 5.42, -0.1, PO + 0.12, S);
    const NS = 28, rise = 5.2 / NS, run = 0.4, us = P1 - 1.2 - NS * run;
    for (let k = 0; k < NS; k++) {                                        // brick-sided stair, stone treads
      fbox(e, us + k * run, P1 - 1.2, Math.max(0, k * rise - 0.6), (k + 1) * rise - 0.04, PO, SO, B);
      fbox(e, us + k * run - 0.03, us + (k + 1) * run, (k + 1) * rise - 0.04, (k + 1) * rise, PO, SO - 0.05, S);
    }
    fbox(e, P1 - 1.2, P1, 0, 5.2, PO, SO, B);
    fbox(e, P1 - 1.2, P1, 5.2, 5.42, PO, SO + 0.05, S);
    const rail = (o) => {
      const p0 = at(e, us, o), p1 = at(e, P1 - 1.2, o), p2 = at(e, P1, o);
      rod([p0[0], 1.0, p0[1]], [p1[0], 6.2, p1[1]], 0.035, S); rod([p1[0], 6.2, p1[1]], [p2[0], 6.2, p2[1]], 0.035, S);
      for (let k = 0; k <= 6; k++) { const u = us + k * (P1 - 1.2 - us) / 6, [x, z] = at(e, u, o); const y = (u - us) / (P1 - 1.2 - us) * 5.2; S.push(kit.cyl(0.03, 0.03, 1.0, x, y, z, 5, true)); }
    };
    rail(SO - 0.08);
    fbox(e, 0, P1, 6.25, 6.32, PO - 0.05, PO + 0.05, S);                   // terrace guard rail
    for (let u = 0.5; u < P1; u += 1.6) fbox(e, u, u + 0.05, 5.42, 6.3, PO - 0.03, PO + 0.03, S);
    { const [cx, cz] = at(e, P1 / 2, SO / 2); kit.collideBox(cx, cz, P1 + 0.2, SO, e.ry, 5.4); }
    // faceted glass bays framed by limestone returns (each bay kicks out 1.4 m at its north-east end)
    const NB = 3, bw = UT / NB, KO = 2.1, RT = 0.7;
    for (let b = 0; b < NB; b++) {
      const ua = b * bw, ub = (b + 1) * bw - RT;
      const q0 = at(e, ua, 0), q1 = at(e, ub, KO), len = Math.hypot(q1[0] - q0[0], q1[1] - q0[1]);
      const tx = (q1[0] - q0[0]) / len, tz = (q1[1] - q0[1]) / len, nx = tz * sg, nz = -tx * sg, ry = Math.atan2(-tz, tx);
      const mx = (q0[0] + q1[0]) / 2, mz = (q0[1] + q1[1]) / 2;
      G.push(kit.box(len, EAVE - 5.42, 0.06, mx, 5.42, mz, ry));
      for (let y = 6.6; y < EAVE - 0.3; y += 1.22) S.push(kit.box(len, 0.07, 0.07, mx + nx * 0.06, y, mz + nz * 0.06, ry));
      for (const f of [0.0, 0.34, 0.67]) S.push(kit.box(0.08, EAVE - 5.42, 0.1, q0[0] + tx * len * f + nx * 0.06, 5.42, q0[1] + tz * len * f + nz * 0.06, ry));
      fbox(e, ub, ub + RT, 5.42, EAVE + 0.5, -0.1, KO + 0.2, S);             // limestone return
      fbox(e, ua, ub, EAVE - 0.6, EAVE + 0.5, -0.12, 0.02, S);
      const tri = (y0, y1) => { const r = [at(e, ua, 0), at(e, ub, KO), at(e, ub + 0.01, 0)]; if (sg < 0) r.reverse(); S.push(kit.extrude(r, y0, y1)); };
      tri(EAVE, EAVE + 0.5); tri(5.42, 5.6);
    }
    // galvanised steel pergola to the entrance, limestone wall on its north-east side
    const PU0 = 14.0, PU1 = 19.0, PL = 12.0, PH = 4.7;
    fbox(e, 19.0, 19.6, 0, 3.0, 0, 11.0, S);
    fbox(e, 18.9, 19.7, 3.0, 3.15, -0.05, 11.1, S);
    { const [cx, cz] = at(e, 19.3, 5.5); kit.collideBox(cx, cz, 0.7, 11.2, e.ry, 3.2); }
    for (const [u, os] of [[PU0 + 0.3, [2.4, 4.8, 7.2, 9.6, 11.8]], [PU1 - 0.2, [4.8, 9.6, 11.8]]]) for (const o of os) {
      const [x, z] = at(e, u, o); S.push(kit.cyl(0.17, 0.17, PH, x, 0, z, 8, true)); S.push(kit.box(0.5, 0.35, 0.5, x, 0, z, e.ry));
      kit.collideCircle(x, z, 0.3, PH);
    }
    for (let o = 0.6; o <= PL; o += 1.5) fbox(e, PU0 - 0.4, PU1 + 0.4, PH - 0.1, PH + 0.35, o - 0.1, o + 0.1, S);
    for (const u of [PU0 + 0.3, 16.5, PU1 - 0.2]) fbox(e, u - 0.13, u + 0.13, PH + 0.35, PH + 0.85, -0.2, PL + 0.3, S);
    for (const u of [15.4, 17.6]) fbox(e, u - 0.06, u + 0.06, PH + 0.35, PH + 0.55, 0, PL + 0.2, S);
    for (const o of [PL - 0.1, PL - 2.1]) { const p0 = at(e, PU0 + 0.3, o), p1 = at(e, 16.5, o - 1.0), p2 = at(e, PU1 - 0.2, o);
      rod([p0[0], 2.6, p0[1]], [p1[0], PH - 0.1, p1[1]], 0.07, S); rod([p2[0], 2.6, p2[1]], [p1[0], PH - 0.1, p1[1]], 0.07, S); }
  }
  // the rest of the tip's north-east face is street-style brick
  street(E(238.0, -758.5), { u0: TW - 1.4 });

  // ---------------------------------------------------------------- limestone towers with glass lanterns and hat roofs
  function tower(cx, cz, w, d, ry, h, slots) {
    S.push(kit.box(w, h, d, cx, 0, cz, ry));
    const c = Math.cos(ry), s = Math.sin(ry);
    const P = (lx, lz) => [cx + lx * c + lz * s, cz - lx * s + lz * c];      // local -> world (matches kit.box rotation)
    G.push(kit.box(w - 0.5, 2.5, d - 0.5, cx, h, cz, ry));
    for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const [x, z] = P(sx * (w / 2 - 0.25), sz * (d / 2 - 0.25)); S.push(kit.box(0.5, 2.5, 0.5, x, h, z, ry)); }
    for (const sz of [-1, 1]) { const [x, z] = P(0, sz * (d / 2 - 0.25)); S.push(kit.box(0.12, 2.5, 0.12, x, h, z, ry)); }   // lantern mullions
    const quad = (hx, hz, y) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => { const [x, z] = P(a * hx, b * hz); return [x, y, z]; });
    const y0 = h + 2.5;
    loft(quad(w / 2 + 0.1, d / 2 + 0.1, y0), quad(w / 2 + 2.7, d / 2 + 2.7, y0 + 1.1), M);
    loft(quad(w / 2 + 2.7, d / 2 + 2.7, y0 + 1.1), quad(w / 2 + 2.55, d / 2 + 2.55, y0 + 1.4), M);
    // tall slot windows
    for (const [lx, lz, nx, nz] of slots) {
      const [x, z] = P(lx, lz); const ox = (nx * c + nz * s) * 0.03, oz = (-nx * s + nz * c) * 0.03;
      G.push(kit.box(nz ? 0.45 : 0.1, h - 3.0, nz ? 0.1 : 0.45, x + ox, 1.6, z + oz, ry));
    }
    S.push(kit.box(w + 0.2, 0.3, d + 0.2, cx, h - 0.3, cz, ry));
    kit.collideBox(cx, cz, w + 0.1, d + 0.1, ry, h);
  }
  { // north-east tower at the tip of the angled block
    const B0 = eA.b, ui = [-eA.t[0], -eA.t[1]], ni = [-eA.n[0], -eA.n[1]], k = TW / 2 - 1.4;
    tower(B0[0] + (ui[0] + ni[0]) * k, B0[1] + (ui[1] + ni[1]) * k, TW, TW, eA.ry, 21.2, [[0, -TW / 2 - 0.01, 0, -1], [TW / 2 + 0.01, 1.4, 1, 0]]);
  }
  { // north tower at the end of the west wing
    const e10 = E(169.2, -776.8);
    tower(171.9, -772.6, 6.7, 9.4, e10.ry, 21.0, [[0.8, -4.71, 0, -1], [-3.36, -1.6, -1, 0]]);
  }

  // ---------------------------------------------------------------- roofs: eave slab + low hipped standing-seam roofs
  const OV = 1.25;
  const roofRing = [[241.4, -702.3], [205.5, -700.9], [182.8, -700.6], [161.8, -701.3], [161.6, -706.0], [148.3, -705.6],
    [147.9, -770.4], [182.3, -771.6], [179.4, -750.7], [177.9, -726.8], [187.6, -726.9], [200.7, -732.2], [201.6, -729.2],
    [218.9, -734.4], [214.5, -745.8], [238.0, -758.5], [244.0, -747.0], [253.0, -747.5], [253.4, -726.7], [253.7, -707.8],
    [245.1, -707.6]];
  const RR = kit.offset(roofRing, OV);
  M.push(kit.extrude(RR, EAVE, SLAB));
  function hip(cx, cz, L, W, ang, y, rise) {          // ridge along local x; ang = rotation about y (kit.box sense)
    const c = Math.cos(ang), s = Math.sin(ang), P = (lx, lz, yy) => [cx + lx * c + lz * s, yy, cz - lx * s + lz * c];
    const hl = L / 2, hw = W / 2, r = Math.max(0, hl - hw), Y = y + rise;
    const c0 = P(-hl, -hw, y), c1 = P(hl, -hw, y), c2 = P(hl, hw, y), c3 = P(-hl, hw, y), e0 = P(-r, 0, Y), e1 = P(r, 0, Y);
    const pos = [], tri = (a, b, d) => pos.push(...a, ...b, ...d);
    tri(c0, e1, c1); tri(c0, e0, e1); tri(c2, e1, e0); tri(c2, e0, c3); tri(c1, e1, c2); tri(c3, e0, c0);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    // orient all faces upward
    const p = g.attributes.position.array;
    for (let i = 0; i < p.length; i += 9) {
      const ux = p[i + 3] - p[i], uz = p[i + 5] - p[i + 2], vx = p[i + 6] - p[i], vz = p[i + 8] - p[i + 2];
      if (uz * vx - ux * vz < 0) for (let k = 0; k < 3; k++) { const t = p[i + 3 + k]; p[i + 3 + k] = p[i + 6 + k]; p[i + 6 + k] = t; }
    }
    g.computeVertexNormals(); M.push(g);
  }
  const k = 0.3, cap = 4.0;
  const hipR = (x0, x1, z0, z1, along) => {
    const L = along === 'x' ? x1 - x0 : z1 - z0, W = along === 'x' ? z1 - z0 : x1 - x0;
    hip((x0 + x1) / 2, (z0 + z1) / 2, L, W, along === 'x' ? 0 : Math.PI / 2, SLAB, Math.min(cap, W / 2 * k));
  };
  hipR(148.3 - OV, 253.7 + OV, -727.6 - OV, -700.6 + OV, 'x');             // south range
  hipR(147.9 - OV, 177.9 + OV, -770.5 - OV, -714.0, 'z');                  // west wing
  hipR(244.0 - OV, 253.4 + OV, -747.2 - OV, -714.0, 'z');                  // Goodwin range

  // ---------------------------------------------------------------- meshes
  const brick = kit.material({ color: '#6c3326', kind: 0, top: '#783b2b', y0: 0, y1: 13 });
  const stone = kit.material({ color: '#cfc8b8', kind: 1, top: '#d6d0c2', y0: 0, y1: 22 });
  const glass = kit.material({ color: '#1d282e', kind: 4 });
  const roof = kit.material({ color: '#5a6066', kind: 5, rough: 0.5, metal: 0.6 });
  const copper = kit.material({ color: '#4f9283', top: '#62a596', kind: 5, y0: 14.5, y1: 22.5, rough: 0.55, metal: 0.35 });
  group.add(kit.merge(B, brick), kit.merge(S, stone), kit.merge(G, glass), kit.merge(M, roof), kit.merge(C, copper));
  return { object: group };
}
