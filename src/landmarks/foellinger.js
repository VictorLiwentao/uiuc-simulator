// Foellinger Auditorium (Clarence H. Blackall, 1907). Beaux-Arts: red brick and Indiana limestone.
// North (Main Quad) front: a loggia of six giant Ionic columns (1-2-2-1) in antis between brick end bays, three
// arched entrance doors, limestone entablature, a brick attic with inset panels and a verdigris copper cornice with
// lyre cresting. Behind it the round auditorium drum (120 ft across) carries a low ribbed metal dome with an
// openwork crown ring and a pineapple finial. Lower wings with bowed ends flank the front; a 1980s stage block sits
// at the back. Wide steps lead down to a forecourt closed by a limestone balustrade.
export const meta = {
  name: 'Foellinger Auditorium',
  osm: ['w49898803'],
  flyover: { r: 78, h: 20, y: 14, a0: Math.PI - 0.45, center: [-0.5, 148] },
};

export function build(kit) {
  const { THREE, PALETTE } = kit;
  const AX = -0.5;          // building axis (x); OSM pieces disagree by ~2.5 m, so one shared axis is used
  const X = (u) => AX + u;
  const DZ = 153, DR = 18.3; // drum centre z and radius
  const B = [], S = [], G = [], M = []; // brick, limestone, glass/dark, metal (verdigris below ~17 m, dome grey above)

  const box = (w, h, d, u, y, z, ry = 0) => kit.box(w, h, d, X(u), y, z, ry);
  const rectRing = (u0, u1, z0, z1) => [[X(u0), z0], [X(u1), z0], [X(u1), z1], [X(u0), z1]];

  // ---------------------------------------------------------------- helpers
  // North-facing wall slab (outer face at zFace, extends south by depth) with rect / arched holes.
  function slabN(u0, u1, y0, y1, zFace, depth, holes, out) {
    const sh = new THREE.Shape();
    sh.moveTo(X(u0), y0); sh.lineTo(X(u1), y0); sh.lineTo(X(u1), y1); sh.lineTo(X(u0), y1); sh.lineTo(X(u0), y0);
    for (const h of holes) {
      const p = new THREE.Path();
      if (h.arch) {
        const r = h.w / 2, a = X(h.u - r), b = X(h.u + r);
        p.moveTo(a, h.y0); p.lineTo(b, h.y0); p.lineTo(b, h.ys); p.absarc(X(h.u), h.ys, r, 0, Math.PI, false); p.lineTo(a, h.y0);
      } else {
        const a = X(h.u - h.w / 2), b = X(h.u + h.w / 2);
        p.moveTo(a, h.y0); p.lineTo(b, h.y0); p.lineTo(b, h.y1); p.lineTo(a, h.y1); p.lineTo(a, h.y0);
      }
      sh.holes.push(p);
    }
    const g = new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: false, curveSegments: 10 });
    g.translate(0, 0, zFace); out.push(g);
  }
  // A window set into a slab: glass pane at the core face, meeting rail, stone sill and lintel.
  function recessedWindow(u, w, y0, y1, zFace, depth, opts = {}) {
    G.push(box(w, y1 - y0, 0.05, u, y0, zFace + depth - 0.03));
    S.push(box(w, 0.07, 0.06, u, (y0 + y1) / 2, zFace + depth - 0.07));        // meeting rail
    S.push(box(0.06, y1 - y0, 0.05, u, y0, zFace + depth - 0.07));             // centre mullion
    S.push(box(w + 0.35, 0.14, 0.3, u, y0 - 0.14, zFace - 0.12));               // sill
    if (opts.lintel !== false) S.push(box(w + 0.3, 0.3, 0.1, u, y1, zFace - 0.06));
    if (opts.key) S.push(box(0.42, 0.55, 0.16, u, y1 - 0.05, zFace - 0.1));       // keystone
  }
  // A framed window on any wall: stone frame proud of the wall, glass proud of the frame. (nx, nz) = outward normal.
  function framedWindow(px, pz, nx, nz, w, y0, y1) {
    const ry = Math.atan2(nx, nz);
    S.push(kit.box(w + 0.4, y1 - y0 + 0.45, 0.12, px + nx * 0.04, y0 - 0.2, pz + nz * 0.04, ry));
    G.push(kit.box(w, y1 - y0, 0.06, px + nx * 0.12, y0, pz + nz * 0.12, ry));
    S.push(kit.box(w + 0.1, 0.07, 0.05, px + nx * 0.16, (y0 + y1) / 2, pz + nz * 0.16, ry));
  }
  // decorative flat panel (stone) on a north face
  const panelN = (u, w, y0, y1, zFace, proud = 0.06) => S.push(box(w, y1 - y0, proud + 0.02, u, y0, zFace - proud / 2 + 0.01));

  // ---------------------------------------------------------------- key levels (m above grade)
  const FLOOR = 1.3;                    // loggia / ground floor level (top of the steps)
  const ARCH0 = 10.6, FRIEZE0 = 11.2, CORN0 = 12.5, CORN1 = 13.4; // entablature
  const ATT1 = 15.6, COP1 = 16.4;       // attic top, copper cornice top
  const ZF = 128.6;                     // front face of the central pavilion
  const ZL = 132.0;                     // loggia back wall
  const ZW = 130.6;                     // front face of the wings
  const ZB = 140.4;                     // back of the front range
  const SKIN = 0.28;                    // window reveal depth

  // ---------------------------------------------------------------- central pavilion
  // end bays (brick, with windows), solid core behind a skin
  for (const s of [-1, 1]) {
    const ua = s < 0 ? -15 : 9.5, ub = s < 0 ? -9.5 : 15, uc = s * 12.25;
    B.push(kit.extrude(rectRing(ua, ub, ZF + SKIN, ZB), FLOOR, CORN0));
    slabN(ua, ub, FLOOR, ARCH0, ZF, SKIN, [{ u: uc, w: 1.75, y0: 2.2, y1: 4.75 }, { u: uc, w: 1.75, y0: 7.9, y1: 10.35 }], B);
    recessedWindow(uc, 1.75, 2.2, 4.75, ZF, SKIN, { key: true });
    recessedWindow(uc, 1.75, 7.9, 10.35, ZF, SKIN);
    panelN(uc, 1.9, 5.75, 6.45, ZF);                         // inset tile panel
    S.push(box(ub - ua + 0.02, 0.3, 0.12, (ua + ub) / 2, 7.0, ZF - 0.06)); // belt course
    // side return of the pavilion in front of the wing
    B.push(box(0.4, ARCH0 - FLOOR, ZW - ZF, s * 14.8, FLOOR, (ZF + ZW) / 2));
  }
  // loggia back wall with three arched doors
  const doors = [-6.2, 0, 6.2], DW = 2.9, DS = 4.85, DR2 = DW / 2;
  B.push(kit.extrude(rectRing(-9.5, 9.5, ZL + SKIN, ZB), FLOOR, CORN0));
  slabN(-9.5, 9.5, FLOOR, ARCH0, ZL, SKIN, doors.map(u => ({ u, w: DW, y0: FLOOR, ys: DS, arch: true })), B);
  S.push(box(19.0, 0.3, 0.12, 0, 7.0, ZL - 0.06));             // belt course across the loggia
  for (const u of doors) {
    const zg = ZL + SKIN - 0.03;
    G.push(box(DW, DS + DR2 - FLOOR, 0.05, u, FLOOR, zg));
    // door frames (painted bronze-tan, close to the limestone tone): mullions, transom, fanlight bars
    for (const k of [-1.5, -0.5, 0.5, 1.5]) S.push(box(0.16, DS - FLOOR, 0.08, u + k * DW / 3 * (Math.abs(k) > 1 ? 0.97 : 1), FLOOR, zg - 0.05));
    for (const k of [-1, 0, 1]) S.push(box(0.09, DS - FLOOR, 0.07, u + k * DW / 3, FLOOR, zg - 0.04));
    S.push(box(DW, 0.14, 0.08, u, 3.9, zg - 0.05));
    S.push(box(DW, 0.5, 0.07, u, FLOOR, zg - 0.04));          // kick rail
    S.push(box(DW, 0.1, 0.07, u, 2.45, zg - 0.04));
    S.push(box(DW, 0.16, 0.08, u, DS - 0.08, zg - 0.05));
    for (const a of [Math.PI / 4, Math.PI / 2, 3 * Math.PI / 4]) {
      const g = new THREE.BoxGeometry(0.07, DR2, 0.06); g.translate(0, DR2 / 2, 0); g.rotateZ(a - Math.PI / 2);
      g.translate(X(u), DS, zg - 0.05); S.push(g);
    }
    // stone archivolt and keystone bracket
    const sh = new THREE.Shape(), ro = DR2 + 0.32;
    sh.moveTo(X(u) - ro, DS); sh.absarc(X(u), DS, ro, Math.PI, 0, true); sh.lineTo(X(u) + DR2, DS);
    sh.absarc(X(u), DS, DR2, 0, Math.PI, false); sh.lineTo(X(u) - ro, DS);
    const ag = new THREE.ExtrudeGeometry(sh, { depth: 0.12, bevelEnabled: false, curveSegments: 10 });
    ag.translate(0, 0, ZL - 0.1); S.push(ag);
    S.push(box(0.5, 0.75, 0.3, u, DS + DR2 - 0.1, ZL - 0.22));
    // limestone panel with roundel above
    panelN(u, 2.65, 7.8, 10.0, ZL, 0.1);
    S.push(new THREE.CylinderGeometry(0.62, 0.62, 0.08, 14).rotateX(Math.PI / 2).translate(X(u), 8.9, ZL - 0.14));
  }
  // loggia floor
  S.push(kit.extrude(rectRing(-9.5, 9.5, ZF - 0.02, ZL + 0.01), 0, FLOOR));
  // columns: 1-2-2-1 giant Ionic order
  const ZC = 129.45;
  for (const u of [-8.6, -3.9, -2.3, 2.3, 3.9, 8.6]) {
    S.push(box(1.5, 0.22, 1.5, u, FLOOR, ZC));
    S.push(kit.cyl(0.74, 0.76, 0.32, X(u), FLOOR + 0.22, ZC, 14));
    S.push(kit.cyl(0.52, 0.6, 8.1, X(u), FLOOR + 0.54, ZC, 16, true));
    S.push(kit.cyl(0.66, 0.55, 0.25, X(u), 9.95, ZC, 14));
    S.push(box(1.35, 0.32, 1.05, u, 10.1, ZC));
    for (const s of [-1, 1]) S.push(new THREE.CylinderGeometry(0.25, 0.25, 1.1, 10).rotateX(Math.PI / 2).translate(X(u + s * 0.66), 10.2, ZC));
    S.push(box(1.42, 0.12, 1.42, u, 10.45, ZC));
  }
  // entablature over the pavilion (offset rings give the projecting cornice)
  const pav = rectRing(-15, 15, ZF, ZB);
  S.push(kit.extrude(kit.offset(pav, 0.06), ARCH0, FRIEZE0));
  S.push(kit.extrude(kit.offset(pav, 0.02), FRIEZE0, CORN0 - 0.2));
  S.push(kit.extrude(kit.offset(pav, 0.25), CORN0 - 0.2, CORN0));
  S.push(kit.extrude(kit.offset(pav, 0.42), CORN0, CORN0 + 0.4));
  S.push(kit.extrude(kit.offset(pav, 0.7), CORN0 + 0.4, CORN1));
  for (let i = 0; i < 46; i++) S.push(box(0.16, 0.2, 0.2, -14.85 + i * 0.66, CORN0 - 0.2, ZF - 0.33)); // dentils
  for (const u of [-12.25, -9.0, 9.0, 12.25]) // frieze wreaths
    S.push(new THREE.CylinderGeometry(0.4, 0.4, 0.1, 12).rotateX(Math.PI / 2).translate(X(u), 11.85, ZF - 0.06));
  // attic: brick with limestone base moulding and inset panels / roundels
  const att = rectRing(-15, 15, ZF + 0.18, ZB);
  S.push(kit.extrude(kit.offset(att, 0.12), CORN1, CORN1 + 0.5));
  B.push(kit.extrude(att, CORN1 + 0.5, ATT1));
  S.push(kit.extrude(kit.offset(att, 0.06), ATT1 - 0.25, ATT1));
  for (const u of [-12.2, -6.2, 0, 6.2, 12.2]) panelN(u, 2.3, 14.35, 14.95, ZF + 0.18, 0.05);
  for (const u of [-9.15, -3.1, 3.1, 9.15])
    S.push(new THREE.CylinderGeometry(0.32, 0.32, 0.08, 12).rotateX(Math.PI / 2).translate(X(u), 14.65, ZF + 0.14));
  // verdigris copper cornice with lyre cresting
  M.push(kit.extrude(kit.offset(att, 0.55), ATT1, ATT1 + 0.45));
  M.push(kit.extrude(kit.offset(att, 0.3), ATT1 + 0.45, COP1));
  const lyre = (px, pz, ry, sc = 1) => {
    const parts = [];
    parts.push(new THREE.BoxGeometry(0.75 * sc, 0.22 * sc, 0.2).translate(0, 0.11 * sc, 0));
    for (const s of [-1, 1]) parts.push(new THREE.BoxGeometry(0.13 * sc, 0.95 * sc, 0.14).rotateZ(-s * 0.32).translate(s * 0.24 * sc, 0.62 * sc, 0));
    parts.push(new THREE.BoxGeometry(0.9 * sc, 0.1 * sc, 0.14).translate(0, 1.05 * sc, 0));
    parts.push(new THREE.BoxGeometry(0.3 * sc, 0.3 * sc, 0.12).rotateZ(Math.PI / 4).translate(0, 1.25 * sc, 0));
    for (const g of parts) { g.rotateY(ry); g.translate(px, COP1, pz); M.push(g); }
  };
  const diamond = (px, pz, ry) => M.push(new THREE.BoxGeometry(0.38, 0.38, 0.1).rotateZ(Math.PI / 4).rotateY(ry).translate(px, COP1 + 0.3, pz));
  const zc = ZF + 0.18 - 0.45;
  const bigU = [-14.6, -10.1, -3.1, 3.1, 10.1, 14.6];
  for (const u of bigU) lyre(X(u), zc, 0, 0.8);
  for (let u = -13.85; u < 13.9; u += 0.75) if (bigU.every(b => Math.abs(b - u) > 0.5)) diamond(X(u), zc, 0);
  M.push(box(30.0, 0.22, 0.08, 0, COP1, zc));                 // low cresting band
  for (const s of [-1, 1]) M.push(box(0.08, 0.22, ZB - ZF - 1.0, s * 15.45, COP1, (ZF + ZB) / 2 + 0.3));
  for (const s of [-1, 1]) {
    lyre(X(s * 15.45), ZB - 0.6, Math.PI / 2, 0.8);
    for (let z = ZF + 1.0; z < ZB - 1.2; z += 0.8) diamond(X(s * 15.45), z, Math.PI / 2);
  }

  // ---------------------------------------------------------------- wings with bowed ends
  for (const s of [-1, 1]) {
    const R = 6.77, cu = s * 14.83, cz = 135.5, a = Math.asin(4.9 / R);
    const ring = [[X(s * 15), ZW]];
    const bow = [];
    for (let i = 0; i <= 8; i++) {
      const t = -a + (2 * a * i) / 8;                    // from front corner to back corner
      bow.push([X(cu + s * R * Math.cos(t)), cz + R * Math.sin(t)]);
    }
    ring.push(...bow, [X(s * 15), ZB]);
    const wr = s < 0 ? ring : ring.slice().reverse();    // keep CCW-ish order irrelevant for extrude
    B.push(kit.extrude(kit.offset(wr, -SKIN), FLOOR, ARCH0));
    // front face skin with window
    const ua = s < 0 ? -19.5 : 15, ub = s < 0 ? -15 : 19.5, uw = s * 17.25;
    slabN(ua, ub, FLOOR, ARCH0, ZW, SKIN, [{ u: uw, w: 1.6, y0: 2.2, y1: 4.6 }], B);
    recessedWindow(uw, 1.6, 2.2, 4.6, ZW, SKIN, { key: true });
    panelN(uw, 1.8, 5.55, 6.15, ZW);
    S.push(box(4.5, 0.3, 0.12, s * 17.25, 7.0, ZW - 0.06));
    // diamond panel at the upper level
    panelN(uw, 2.6, 7.9, 9.7, ZW, 0.08);
    S.push(new THREE.BoxGeometry(1.0, 1.0, 0.1).rotateZ(Math.PI / 4).translate(X(uw), 8.8, ZW - 0.12));
    // bow: brick shell, three upper windows, blind panels below, a small pedimented door
    B.push(kit.extrude(bow.concat([[X(cu), cz]]), FLOOR, ARCH0));
    for (const t of [-0.45, 0, 0.45]) {
      const nx = s * Math.cos(t), nz = Math.sin(t);
      const px = X(cu) + nx * R, pz = cz + nz * R;
      framedWindow(px, pz, nx, nz, 1.3, 7.9, 10.0);
      if (t !== 0) S.push(kit.box(1.6, 0.55, 0.12, px + nx * 0.04, 5.6, pz + nz * 0.04, Math.atan2(nx, nz)));
    }
    { const px = X(cu) + s * R, ry = Math.atan2(s, 0);
      S.push(kit.box(2.2, 3.4, 0.25, px + s * 0.08, FLOOR - 0.1, cz, ry));
      G.push(kit.box(1.3, 2.6, 0.1, px + s * 0.22, FLOOR, cz, ry));
      const pd = new THREE.CylinderGeometry(0.01, 1.5, 0.7, 3, 1).scale(1, 1, 0.12); // low pediment
      pd.rotateY(ry); pd.translate(px + s * 0.25, FLOOR + 3.55, cz); S.push(pd); }
    // limestone entablature band and cornice continue round the wing; low roof
    S.push(kit.extrude(kit.offset(wr, 0.06), ARCH0, CORN0));
    S.push(kit.extrude(kit.offset(wr, 0.28), CORN0, CORN0 + 0.4));
    S.push(kit.extrude(kit.offset(wr, 0.55), CORN0 + 0.4, CORN1));
    S.push(kit.extrude(kit.offset(wr, -0.3), CORN1, CORN1 + 0.35));
    // base course
    S.push(kit.extrude(kit.offset(wr, 0.1), 0, FLOOR));
    S.push(kit.extrude(kit.offset(wr, 0.04), FLOOR, FLOOR + 0.25));
    kit.collidePoly(kit.offset(wr, 0.1), 14);
  }
  // pavilion base course
  for (const s of [-1, 1]) {
    const r = rectRing(s < 0 ? -15.1 : 9.5, s < 0 ? -9.5 : 15.1, ZF - 0.1, ZB);
    S.push(kit.extrude(r, 0, FLOOR)); S.push(kit.extrude(rectRing(s < 0 ? -15.05 : 9.5, s < 0 ? -9.5 : 15.05, ZF - 0.05, ZB), FLOOR, FLOOR + 0.25));
  }
  kit.collidePoly(rectRing(-15.1, 15.1, ZF - 0.1, ZB), 16);

  // ---------------------------------------------------------------- steps, cheek pedestals, lamps
  const NST = 8, RISE = FLOOR / NST, RUN = 0.375, ZS = ZF - NST * RUN;
  for (let i = 0; i < NST; i++) S.push(box(19.0, RISE * (i + 1), ZF - (ZS + i * RUN), 0, 0, (ZS + i * RUN + ZF) / 2));
  for (const s of [-1, 1]) {
    S.push(box(2.1, 1.55, ZF - ZS + 0.2, s * 10.55, 0, (ZS - 0.2 + ZF) / 2));
    S.push(box(2.3, 0.15, ZF - ZS + 0.4, s * 10.55, 1.55, (ZS - 0.2 + ZF) / 2));
    S.push(box(0.7, 0.4, 0.7, s * 10.55, 1.7, ZS + 0.9));
    const lx = X(s * 10.55), lz = ZS + 0.9;
    M.push(kit.cyl(0.07, 0.1, 3.0, lx, 2.1, lz, 8, true));
    M.push(kit.box(1.0, 0.06, 0.06, lx, 4.65, lz)); M.push(kit.box(0.06, 0.06, 1.0, lx, 4.65, lz));
    for (const [dx, dz, dy] of [[0, 0, 5.25], [0.5, 0, 4.85], [-0.5, 0, 4.85], [0, 0.5, 4.85], [0, -0.5, 4.85]])
      S.push(new THREE.IcosahedronGeometry(0.19, 1).translate(lx + dx, dy, lz + dz));
  }
  // handrails down the steps
  for (const u of [-4.6, 4.6]) {
    const g = new THREE.BoxGeometry(0.05, 0.05, Math.hypot(ZF - ZS, FLOOR)); g.rotateX(Math.atan2(FLOOR, ZF - ZS));
    g.translate(X(u), FLOOR / 2 + 0.9, (ZS + ZF) / 2); M.push(g);
    for (const z of [ZS + 0.2, ZF - 0.3]) M.push(kit.cyl(0.03, 0.03, 0.9, X(u), (z - ZS) / (ZF - ZS) * FLOOR, z, 6, true));
  }
  kit.collideBox(X(0), (ZS - 0.4 + ZF) / 2, 23.4, ZF - ZS + 0.4, 0, 1.6);

  // ---------------------------------------------------------------- forecourt and balustrade
  const ZBAL = 121.0, UB = 27;
  S.push(kit.box(2 * UB, 0.03, ZF - ZBAL, X(0), 0, (ZBAL + ZF) / 2));
  function balRun(ax, az, bx, bz) {
    const L = Math.hypot(bx - ax, bz - az), ry = Math.atan2(bx - ax, bz - az) + Math.PI / 2;
    const cx = (ax + bx) / 2, cz = (az + bz) / 2, dx = (bx - ax) / L, dz = (bz - az) / L;
    S.push(kit.box(L, 0.3, 0.55, cx, 0, cz, ry));
    S.push(kit.box(L, 0.16, 0.46, cx, 0.86, cz, ry));
    const n = Math.max(1, Math.floor(L / 0.32));
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n * L;
      S.push(kit.cyl(0.065, 0.1, 0.56, ax + dx * t, 0.3, az + dz * t, 6, true));
    }
    kit.collideBox(cx, cz, L, 0.6, Math.atan2(-(bz - az), bx - ax), 1.1);
  }
  const post = (x, z) => { S.push(kit.box(0.62, 1.1, 0.62, x, 0, z)); S.push(kit.box(0.72, 0.1, 0.72, x, 1.1, z)); kit.collideBox(x, z, 0.7, 0.7, 0, 1.2); };
  // front run with gates near both ends
  const segs = [[-UB, -24.8], [-22.6, -6], [-6, 6], [6, 22.6], [24.8, UB]];
  for (const [a, b] of segs) balRun(X(a), ZBAL, X(b), ZBAL);
  for (const u of [-UB, -24.8, -22.6, -16, -6, 6, 16, 22.6, 24.8, UB]) post(X(u), ZBAL);
  for (const s of [-1, 1]) {
    balRun(X(s * UB), ZBAL, X(s * UB), 130.2);
    post(X(s * UB), 125.6);
    balRun(X(s * UB), 130.2, X(s * 21.9), 130.2);
    post(X(s * UB), 130.2);
    // three steps up at each gate (the forecourt sits a little above the lawn edge)
    for (let i = 0; i < 2; i++) S.push(box(2.2, 0.12 * (2 - i), 0.35, s * 23.7, 0, ZBAL - 0.55 + i * 0.3));
  }

  // ---------------------------------------------------------------- auditorium drum
  const dX = X(0);
  S.push(kit.cyl(DR + 0.12, DR + 0.12, FLOOR, dX, 0, DZ, 48));
  S.push(kit.cyl(DR + 0.05, DR + 0.05, 0.25, dX, FLOOR, DZ, 48, true));
  B.push(kit.cyl(DR, DR, ARCH0 - FLOOR, dX, FLOOR, DZ, 48, true));
  S.push(kit.cyl(DR + 0.06, DR + 0.06, CORN0 - ARCH0, dX, ARCH0, DZ, 48, true));
  S.push(kit.cyl(DR + 0.3, DR + 0.3, 0.4, dX, CORN0, DZ, 48, true));
  S.push(kit.cyl(DR + 0.55, DR + 0.55, CORN1 - CORN0 - 0.4, dX, CORN0 + 0.4, DZ, 48));
  B.push(kit.cyl(DR, DR, ATT1 - CORN1, dX, CORN1, DZ, 48, true));
  M.push(kit.cyl(DR + 0.5, DR + 0.5, 0.45, dX, ATT1, DZ, 48));
  M.push(kit.cyl(DR + 0.28, DR + 0.28, COP1 - ATT1 - 0.45, dX, ATT1 + 0.45, DZ, 48));
  kit.collidePoly(Array.from({ length: 24 }, (_, i) => { const a = i / 24 * Math.PI * 2; return [dX + Math.cos(a) * (DR + 0.2), DZ + Math.sin(a) * (DR + 0.2)]; }), 16);
  // drum windows, attic panels and cresting on the exposed east and west arcs
  for (const base of [0, Math.PI]) {
    for (let k = -3; k <= 3; k++) {
      const a = base + k * 0.2, nx = Math.cos(a), nz = Math.sin(a);
      const px = dX + nx * DR, pz = DZ + nz * DR;
      framedWindow(px, pz, nx, nz, 1.5, 7.9, 10.2);
      framedWindow(px, pz, nx, nz, 1.5, 2.4, 4.8);
      S.push(kit.box(1.9, 0.5, 0.1, px + nx * 0.03, 14.3, pz + nz * 0.03, Math.atan2(nx, nz)));
      S.push(kit.box(1.9, 0.3, 0.1, px + nx * 0.03, 7.0, pz + nz * 0.03, Math.atan2(nx, nz)));
    }
  }
  for (let i = 0; i < 40; i++) {
    const a = i / 40 * Math.PI * 2, nx = Math.cos(a), nz = Math.sin(a);
    if (nz < -0.75) continue;                          // hidden behind the front attic
    const px = dX + nx * (DR + 0.32), pz = DZ + nz * (DR + 0.32), ry = Math.atan2(nx, nz);
    if (i % 5 === 0) lyre(px, pz, ry, 0.8); else diamond(px, pz, ry);
  }

  // ---------------------------------------------------------------- dome
  // skirt (low metal ring roof), base moulding, ribbed segmental dome, openwork crown ring, cap and finial
  const lathe = (pts, seg = 32) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg).translate(dX, 0, DZ);
  M.push(lathe([[DR + 0.1, COP1 - 0.01], [17.75, 17.5], [16.95, 18.6]], 48));
  M.push(kit.cyl(16.95, 17.1, 0.5, dX, 18.6, DZ, 48));
  const prof = [];
  const yc = 6.915, Rd = 20.35, t0 = Math.atan2(19.1 - yc, 16.3), t1 = Math.atan2(26.2 - yc, 6.5);
  for (let j = 0; j <= 10; j++) { const t = t0 + (t1 - t0) * j / 10; prof.push([Rd * Math.cos(t), yc + Rd * Math.sin(t)]); }
  M.push(lathe([[16.95, 19.1], ...prof], 32));
  // ribs
  {
    const NR = 32, pos = [], hgt = 0.17, w = 0.14;
    for (let k = 0; k < NR; k++) {
      const phi = k / NR * Math.PI * 2, sp = Math.sin(phi), cp = Math.cos(phi);
      const P = [], N = [];
      for (let j = 0; j < prof.length; j++) {
        const [r, y] = prof[j], t = t0 + (t1 - t0) * j / 10;
        P.push([dX + r * sp, y, DZ + r * cp]); N.push([Math.cos(t) * sp, Math.sin(t), Math.cos(t) * cp]);
      }
      const T = [cp, 0, -sp];
      const at = (j, side, top) => { const p = P[j], n = N[j], ww = top ? w * 0.6 : w; return [p[0] + n[0] * (top ? hgt : -0.02) + T[0] * ww * side, p[1] + n[1] * (top ? hgt : -0.02), p[2] + n[2] * (top ? hgt : -0.02) + T[2] * ww * side]; };
      const tri = (a, b, c) => pos.push(...a, ...b, ...c);
      for (let j = 0; j < prof.length - 1; j++) {
        const bl0 = at(j, -1, 0), bl1 = at(j + 1, -1, 0), tl0 = at(j, -1, 1), tl1 = at(j + 1, -1, 1);
        const br0 = at(j, 1, 0), br1 = at(j + 1, 1, 0), tr0 = at(j, 1, 1), tr1 = at(j + 1, 1, 1);
        tri(bl0, tl0, tl1); tri(bl0, tl1, bl1);
        tri(tl0, tr0, tr1); tri(tl0, tr1, tl1);
        tri(br0, br1, tr1); tri(br0, tr1, tr0);
      }
    }
    const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); rg.computeVertexNormals();
    M.push(rg);
  }
  // horizontal band a third of the way up the dome
  { const j = 3, [r, y] = prof[j]; M.push(kit.cyl(r - 0.35, r + 0.12, 0.3, dX, y - 0.15, DZ, 32, true)); }
  // crown: dark openwork ring with stone-coloured posts, copper cornice, low cap, pineapple finial
  G.push(kit.cyl(6.45, 6.45, 1.2, dX, 26.15, DZ, 32));
  for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2; M.push(kit.box(0.3, 1.2, 0.3, dX + Math.cos(a) * 6.5, 26.15, DZ + Math.sin(a) * 6.5, -a)); }
  M.push(kit.cyl(6.8, 6.6, 0.35, dX, 27.35, DZ, 32));
  M.push(lathe([[6.5, 27.7], [4.5, 28.0], [1.2, 28.35], [0.01, 28.4]], 24));
  M.push(kit.cyl(0.18, 0.28, 0.6, dX, 28.35, DZ, 8));
  M.push(new THREE.SphereGeometry(0.42, 10, 8).scale(1, 1.6, 1).translate(dX, 29.45, DZ));
  M.push(kit.cyl(0.02, 0.12, 0.45, dX, 30.0, DZ, 6));

  // ---------------------------------------------------------------- rear stage block (1980s addition)
  const rear = rectRing(-14.75, 14.75, 166, 180.8);
  S.push(kit.extrude(kit.offset(rear, 0.1), 0, FLOOR));
  B.push(kit.extrude(rear, FLOOR, 13.2));
  S.push(kit.extrude(kit.offset(rear, 0.08), 7.0, 7.3));
  S.push(kit.extrude(kit.offset(rear, 0.25), 13.2, 14.0));
  kit.collidePoly(kit.offset(rear, 0.1), 14);
  for (const s of [-1, 1]) for (const z of [170.5, 176.5]) for (const [y0, y1] of [[2.4, 4.8], [8.0, 10.4]]) framedWindow(X(s * 14.75), z, s, 0, 1.5, y0, y1);
  for (const u of [-9, -3, 3, 9]) framedWindow(X(u), 180.8, 0, 1, 1.5, 8.0, 10.4);
  G.push(box(3.2, 3.2, 0.1, 0, 0, 180.85)); S.push(box(3.8, 0.4, 0.2, 0, 3.2, 180.9));

  // ---------------------------------------------------------------- materials and meshes
  const brick = kit.material({ color: '#84452f', kind: 0, top: '#8c4b36', y0: 0, y1: 16 });
  const stone = kit.material({ color: PALETTE.limestone, kind: 2, top: '#ddd3bd', y0: 0, y1: 14 });
  const glass = kit.material({ color: '#1f2a30', kind: 4 });
  // verdigris copper (cornices, cresting, lamp posts) below ~17 m, weathered blue-grey dome metal above
  const metal = kit.material({ color: '#5f9886', top: '#718282', kind: 5, y0: 17.0, y1: 17.8, rough: 0.6, metal: 0.35 });
  const group = new THREE.Group();
  group.add(kit.merge(B, brick), kit.merge(S, stone), kit.merge(G, glass), kit.merge(M, metal));
  return { object: group };
}
