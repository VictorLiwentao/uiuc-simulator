// National Center for Supercomputing Applications (NCSA) Building, 1205 W Clark St, north of the Siebel Center.
// A four-storey L-plan office building of the 2000s that shares Siebel's campus language: a long east-west range on
// Clark Street with a wing at its west end reaching south toward Siebel. Modelled from a photo of the Clark Street
// (north) front taken from the north-east, on the semicircular drive:
//  - red-brown brick in two storeys of punched windows (silver frames, a transom, stone sills, deep reveals) on a
//    3.2 m grid, over a light cast-stone ground storey of tall storefront glass between stone piers, a stone plinth
//    and a stone band; dark downspouts run the full height every few bays and give the long front its vertical beat;
//  - a continuous fourth-floor glass ribbon with silver mullions on a stone sill, tucked under the eaves;
//  - a full-height silver-mullioned glass curtain wall framed by light fins marks the entrance (on Clark Street, and
//    on the Siebel side in the corner where the wing meets the range), with a narrow stair slot further west;
//  - a low hipped standing-seam metal roof whose eaves oversail the walls by 3 m on dark fascias, carried on a row
//    of tan outrigger beams (herring-boned round the corners), with the soffit dark between them;
//  - the end walls (east, and the south end of the wing) are brick to the eaves with punched windows on all three
//    upper floors and a stair slot; the east end stands on a solid cream stone ground storey, as the photo shows.
// The east end beyond the corner, the south, west and wing faces were not photographed and follow the same system.
// Local frame: origin at the north-west corner, x east along Clark Street, z south; the outline is turned ~0.65 deg.
export const meta = { name: 'National Center for Supercomputing Applications', osm: ['w138520016'] };

export function build(kit) {
  const { THREE } = kit;
  const V3 = THREE.Vector3, V2 = THREE.Vector2;
  const PHI = 0.0114, OX = 147.3, OZ = -847.5;

  // ---------------------------------------------------------------- plan and levels (local metres)
  const XE = 79.04, ZS = 29.57, XD = 21.24, ZW = 42.42;   // east end, south face of the range, wing east face, wing south end
  const PL = 0.5, GF = 3.65, SB = 4.1;                     // plinth top, ground-storey head, top of the stone band
  const ROWS = [[6.0, 8.3], [10.4, 12.4]], R4 = [14.75, 16.9];
  const BS = 14.4, BG0 = 14.72, BG1 = 17.75;               // ribbon: sill bottom, glass bottom, glass top
  const YS = 18.1;                                         // soffit: the walls stop here
  const OV = 3.0, YE = 18.4, FB = 17.85, FT = 18.5;        // eave overhang, roof plane at the fascia, fascia bottom/top
  const K = 0.105;                                         // roof pitch (~6 deg)
  const WW = 1.4;                                          // punched window width

  const C = {
    glass: '#252f36', sky: '#46555e',
    stone: '#cec7b6', base: '#d6d0bf', frame: '#b7bbba', panel: '#c3c5c1',
    roof: '#5b6165', rib: '#6a7074', cap: '#4f5458', fascia: '#2f2b27', beam: '#9a8266', soffit: '#3a322b', pipe: '#36302b',
  };

  // ---------------------------------------------------------------- buckets and low-level helpers
  const mk = (vc, col) => ({ g: [], t: {}, vc, col });
  const Bk = mk(false, '-'), Tr = mk(true, C.stone), Gl = mk(true, C.glass), Mt = mk(true, C.roof);
  const add = (M, g, col) => { if (M.vc) kit.tint(g, col || M.col); M.g.push(g); return g; };
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const crs = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  function tri(M, a, b, c, hint, col) {
    const key = M.vc ? (col || M.col) : '-', T = M.t[key] || (M.t[key] = []);
    if (hint && dot(crs(sub(b, a), sub(c, a)), hint) < 0) T.push(...a, ...c, ...b); else T.push(...a, ...b, ...c);
  }
  function quad(M, a, b, c, d, hint, col) { tri(M, a, b, c, hint, col); tri(M, a, c, d, hint, col); }
  const bx = (M, x0, x1, y0, y1, z0, z1, col) => add(M, kit.box(x1 - x0, y1 - y0, z1 - z0, (x0 + x1) / 2, y0, (z0 + z1) / 2), col);
  // a box from p to q with cross-section a (perpendicular to up) x b (along up)
  function beam(M, p, q, a, b, col, up = [0, 1, 0]) {
    const P = new V3(...p), Q = new V3(...q), L = P.distanceTo(Q);
    const g = new THREE.BoxGeometry(a, b, L);
    g.applyMatrix4(new THREE.Matrix4().lookAt(P, Q, new V3(...up)));
    g.translate((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2); add(M, g, col);
  }

  // A facade plane: origin (px,pz) is its left end seen from outside, (nx,nz) the outward normal, u runs along it.
  // Depth 'dep' is measured inward from the brick face (negative = proud of it).
  function frame(px, pz, nx, nz) {
    const dx = nz, dz = -nx;
    const m = new THREE.Matrix4().makeBasis(new V3(dx, 0, dz), new V3(0, 1, 0), new V3(nx, 0, nz)).setPosition(px, 0, pz);
    return { m, n: [nx, 0, nz], d: [dx, 0, dz], P: (u, y, dep = 0) => [px + dx * u - nx * dep, y, pz + dz * u - nz * dep] };
  }
  // box in facade space: u0..u1 along, y0..y1 up, depth d0..d1
  function fbx(M, fr, u0, u1, y0, y1, d0, d1, col) {
    if (u1 - u0 < 0.005 || y1 - y0 < 0.005) return;
    const g = new THREE.BoxGeometry(u1 - u0, y1 - y0, d1 - d0);
    g.translate((u0 + u1) / 2, (y0 + y1) / 2, -(d0 + d1) / 2); g.applyMatrix4(fr.m); add(M, g, col);
  }
  const fquad = (M, fr, u0, u1, y0, y1, dep, col) => quad(M, fr.P(u0, y0, dep), fr.P(u1, y0, dep), fr.P(u1, y1, dep), fr.P(u0, y1, dep), fr.n, col);
  // wall plane at depth dep with real openings: reveals h.D deep, glass at the back
  function wallAt(M, col, fr, u0, u1, y0, y1, dep, holes) {
    const sh = new THREE.Shape([new V2(u0, y0), new V2(u1, y0), new V2(u1, y1), new V2(u0, y1)]);
    for (const h of holes) sh.holes.push(new THREE.Path([new V2(h.u0, h.y0), new V2(h.u1, h.y0), new V2(h.u1, h.y1), new V2(h.u0, h.y1)]));
    const g = new THREE.ShapeGeometry(sh); g.translate(0, 0, -dep); g.applyMatrix4(fr.m); add(M, g, col);
    for (const h of holes) {
      const p = [[h.u0, h.y0], [h.u1, h.y0], [h.u1, h.y1], [h.u0, h.y1]], cu = (h.u0 + h.u1) / 2, cy = (h.y0 + h.y1) / 2;
      for (let i = 0; i < 4; i++) {
        const a = p[i], b = p[(i + 1) % 4], mu = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
        quad(M, fr.P(a[0], a[1], dep), fr.P(b[0], b[1], dep), fr.P(b[0], b[1], dep + h.D), fr.P(a[0], a[1], dep + h.D),
          [fr.d[0] * (cu - mu), cy - my, fr.d[2] * (cu - mu)], col);
      }
      fquad(Gl, fr, h.u0, h.u1, h.y0, h.y1, dep + h.D);
    }
  }
  // silver window frame just in front of the glass, with transoms at the given heights and optional mullions
  function frames(fr, h, dep, tr = [], mull = []) {
    const d = dep + h.D - 0.035, t = 0.075, q = (a, b, c, e) => fquad(Tr, fr, a, b, c, e, d, C.frame);
    q(h.u0, h.u0 + t, h.y0, h.y1); q(h.u1 - t, h.u1, h.y0, h.y1); q(h.u0 + t, h.u1 - t, h.y0, h.y0 + t); q(h.u0 + t, h.u1 - t, h.y1 - t, h.y1);
    for (const y of tr) q(h.u0 + t, h.u1 - t, y - 0.04, y + 0.04);
    for (const u of mull) q(u - 0.035, u + 0.035, h.y0 + t, h.y1 - t);
  }

  // ---------------------------------------------------------------- one facade
  // o: cw [[u0,u1]] curtain walls; win [u] punched windows; slot [u] stair slots; piers [u]; dsp [u] downspouts;
  // band: fourth-floor ribbon (else brick to the eaves with a third row of windows); ground 'store' | 'solid';
  // solid [[u0,u1]] solid stone stretches in a storefront ground floor; doors [u]; ends [left, right]: 'cx' convex
  // corner, 'cxb' convex corner next to a ribboned face, 'rx' re-entrant corner.
  function facade(fr, L, o) {
    const cw = o.cw || [], segs = [];
    let a = 0; for (const [c0, c1] of cw) { if (c0 > a) segs.push([a, c0]); a = c1; } if (a < L) segs.push([a, L]);
    const ext = (s, side, d) => { const e = side === 0 ? o.ends[0] : o.ends[1]; return (side === 0 ? s === 0 : s === L) && e !== 'rx' ? d : 0; };
    for (const [s0, s1] of segs) {
      const e0 = ext(s0, 0, 0.06), e1 = ext(s1, 1, 0.06);
      fbx(Tr, fr, s0 - e0, s1 + e1, -0.3, PL, -0.06, 0.45, C.stone);                     // plinth
      if (o.ground === 'store') storefront(fr, s0, s1, o); else solidGround(fr, s0, s1, o);
      fbx(Tr, fr, s0 - e0, s1 + e1, GF, SB, -0.06, 0.45, C.stone);                       // stone band
      const holes = [], top = o.band ? BS : YS;
      for (const u of o.win) if (u - WW / 2 > s0 && u + WW / 2 < s1) for (const r of (o.band ? ROWS : [...ROWS, R4])) holes.push({ u0: u - WW / 2, u1: u + WW / 2, y0: r[0], y1: r[1], D: 0.26 });
      for (const u of (o.slot || [])) if (u > s0 && u < s1) holes.push({ u0: u - 0.7, u1: u + 0.7, y0: ROWS[0][0], y1: o.band ? 13.55 : R4[1], D: 0.26, slot: true });
      wallAt(Bk, null, fr, s0, s1, SB, top, 0, holes);
      for (const h of holes) {
        if (h.slot) { const tr = []; for (let y = h.y0 + 1.4; y < h.y1 - 0.4; y += 1.45) tr.push(y); frames(fr, h, 0, tr, [(h.u0 + h.u1) / 2]); }
        else frames(fr, h, 0, [h.y0 + 0.68 * (h.y1 - h.y0)]);
        fbx(Tr, fr, h.u0 - 0.08, h.u1 + 0.08, h.y0 - 0.14, h.y0, -0.07, 0, C.stone);   // stone sill
      }
      if (o.band) ribbon(fr, s0, s1, ext(s0, 0, o.ends[0] === 'cxb' ? 0.12 : 0), ext(s1, 1, o.ends[1] === 'cxb' ? 0.12 : 0));
    }
    for (const [c0, c1] of cw) curtain(fr, c0, c1);
    for (const u of (o.piers || [])) fbx(Tr, fr, u - 0.5, u + 0.5, -0.3, SB + 0.04, -0.1, 0.45, C.stone);
    for (const u of (o.dsp || [])) {
      const [x, , z] = fr.P(u, 0, -0.3);
      add(Mt, new THREE.CylinderGeometry(0.085, 0.085, YS + 0.05, 6, 1, true).translate(x, YS / 2, z), C.pipe);
      fbx(Mt, fr, u - 0.12, u + 0.12, 0, 0.25, -0.42, -0.1, C.pipe);                      // shoe
    }
  }
  // tall storefront glass between the stone piers, set back under the stone band
  function storefront(fr, s0, s1, o) {
    const D = 0.36, piers = (o.piers || []).filter(u => u > s0 && u < s1).sort((a, b) => a - b);
    const solid = (o.solid || []).filter(([a, b]) => b > s0 && a < s1);
    const stops = [s0, ...piers.flatMap(u => [u - 0.5, u + 0.5]), s1];
    for (let i = 0; i < stops.length; i += 2) {
      let b0 = stops[i], b1 = stops[i + 1];
      for (const [a, b] of solid) {                                   // solid stone stretch (end of the front)
        if (a <= b0 + 0.01 && b > b0) { fbx(Tr, fr, b0, Math.min(b, b1), PL - 0.01, GF + 0.01, -0.02, 0.45, C.base); b0 = Math.min(b, b1); }
      }
      if (b1 - b0 < 0.3) continue;
      fquad(Gl, fr, b0, b1, PL, GF, D);
      const ft = (u0, u1, y0, y1) => fbx(Tr, fr, u0, u1, y0, y1, D - 0.1, D - 0.005, C.frame);
      ft(b0, b1, PL, PL + 0.1); ft(b0, b1, GF - 0.1, GF); ft(b0, b1, GF - 0.95, GF - 0.87);
      const n = Math.max(1, Math.round((b1 - b0) / 1.6));
      for (let k = 0; k <= n; k++) { const u = b0 + (b1 - b0) * k / n; ft(u - (k === 0 ? 0 : 0.045), u + (k === n ? 0 : 0.045), PL, GF); }
      for (const u of (o.doors || [])) if (u > b0 + 1.1 && u < b1 - 1.1) {
        for (const du of [-1.0, 0, 1.0]) ft(u + du - 0.06, u + du + 0.06, PL, GF - 0.9);
        for (const du of [-0.5, 0.5]) fbx(Tr, fr, u + du - 0.3, u + du + 0.3, PL + 1.0, PL + 1.06, D - 0.16, D - 0.1, C.frame);   // push bars
      }
    }
  }
  // solid cream stone ground storey with recessed doors
  function solidGround(fr, s0, s1, o) {
    const doors = (o.doors || []).filter(u => u > s0 + 1.5 && u < s1 - 1.5).map(u => ({ u0: u - 1.1, u1: u + 1.1, y0: PL + 0.04, y1: 3.2, D: 0.4 }));
    const wins = (o.gwin || []).filter(u => u > s0 + 1 && u < s1 - 1).map(u => ({ u0: u - WW / 2, u1: u + WW / 2, y0: 1.2, y1: 3.0, D: 0.3 }));
    wallAt(Tr, C.base, fr, s0, s1, PL - 0.01, GF + 0.01, -0.02, [...doors, ...wins]);
    for (const h of doors) {
      frames(fr, h, -0.02, [2.5], [(h.u0 + h.u1) / 2]);
      fbx(Tr, fr, h.u0 - 0.2, h.u1 + 0.2, h.y1, h.y1 + 0.18, -0.12, 0, C.panel);                  // head
      for (const du of [-0.55, 0.55]) fbx(Tr, fr, (h.u0 + h.u1) / 2 + du - 0.3, (h.u0 + h.u1) / 2 + du + 0.3, 1.45, 1.51, h.D - 0.2, h.D - 0.06, C.frame);
    }
    for (const h of wins) frames(fr, h, -0.02, [2.35]);
  }
  // fourth-floor glass ribbon: stone sill, silver mullions and transom, a light head panel up to the soffit
  function ribbon(fr, s0, s1, e0, e1) {
    fbx(Tr, fr, s0 - e0, s1 + e1, BS, BG0, -0.12, 0.3, C.stone);
    fbx(Tr, fr, s0 - e0, s1 + e1, BG1, YS, -0.03, 0.3, C.panel);
    fquad(Gl, fr, s0, s1, BG0, BG1, 0.14, C.sky);
    const n = Math.max(1, Math.round((s1 - s0) / 1.6));
    for (let k = 0; k <= n; k++) {
      const u = s0 + (s1 - s0) * k / n, w = k === 0 || k === n ? 0.14 : 0.06;
      fbx(Tr, fr, Math.max(s0 - e0, u - w), Math.min(s1 + e1, u + w), BG0, BG1, 0.0, 0.14, C.frame);
    }
    fbx(Tr, fr, s0, s1, 16.62, 16.7, 0.06, 0.14, C.frame);
  }
  // full-height curtain wall between light fins, with a pair of entrance doors at the foot
  function curtain(fr, c0, c1) {
    const D = 0.16;
    for (const u of [c0, c1]) fbx(Tr, fr, u - 0.2, u + 0.2, -0.3, YS, -0.32, 0.45, C.panel);
    fquad(Gl, fr, c0 + 0.2, c1 - 0.2, 0, YS, D, C.sky);
    const n = Math.max(2, Math.round((c1 - c0 - 0.4) / 1.75));
    for (let k = 1; k < n; k++) { const u = c0 + 0.2 + (c1 - c0 - 0.4) * k / n; fbx(Tr, fr, u - 0.035, u + 0.035, 0, YS, -0.1, D, C.frame); }
    const hs = [[GF - 0.05, SB, -0.14], [8.95, 9.15, -0.1], [13.35, 13.55, -0.1]];
    for (let y = SB + 0.9; y < YS - 0.4; y += 0.9) if (!hs.some(([a, b]) => y > a - 0.3 && y < b + 0.3)) hs.push([y - 0.025, y + 0.025, -0.05]);
    for (const [y0, y1, d] of hs) fbx(Tr, fr, c0 + 0.2, c1 - 0.2, y0, y1, d, D, C.frame);
    fbx(Tr, fr, c0 + 0.2, c1 - 0.2, 0, 0.12, -0.06, D, C.frame);
    const uc = (c0 + c1) / 2;
    for (const du of [-1.15, 0, 1.15]) fbx(Tr, fr, uc + du - 0.07, uc + du + 0.07, 0, 2.7, -0.08, D, C.frame);
    fbx(Tr, fr, uc - 1.2, uc + 1.2, 2.62, 2.76, -0.08, D, C.frame);
    for (const du of [-0.58, 0.58]) fbx(Tr, fr, uc + du - 0.32, uc + du + 0.32, 1.0, 1.06, -0.04, 0.02, C.frame);   // push bars
    fbx(Tr, fr, c0 - 0.4, c1 + 0.4, -0.3, 0.06, -2.2, 0.0, C.stone);                     // entrance landing
  }

  // ---------------------------------------------------------------- the six faces
  const N = frame(XE, 0, 0, -1), E = frame(XE, ZS, 1, 0), S = frame(XD, ZS, 0, 1);
  const WE = frame(XD, ZW, 1, 0), WS = frame(0, ZW, 0, 1), Wf = frame(0, 0, -1, 0);
  const grid = (u0, n, skip = []) => { const r = []; for (let k = 0; k < n; k++) if (!skip.includes(k)) r.push(+(u0 + 3.2 * k).toFixed(2)); return r; };
  // Clark Street (north) front, as photographed: u runs west from the east end
  facade(N, XE, {
    cw: [[19.0, 26.2]], win: [...grid(4.4, 5), ...grid(28.2, 16, [6])], slot: [47.4],
    piers: [6.0, 12.4, 33.0, 39.4, 45.8, 52.2, 58.6, 65.0, 71.4], dsp: [12.4, 39.4, 65.0],
    band: true, ground: 'store', solid: [[0, 2.6]], ends: ['cx', 'cxb'],
  });
  // east end: brick to the eaves, a stair slot, solid stone ground storey with a door
  facade(E, ZS, { win: [5.2, 8.4, 21.17, 24.37], gwin: [5.2, 8.4, 21.17, 24.37], slot: [ZS / 2], band: false, ground: 'solid', doors: [ZS / 2], ends: ['cxb', 'cxb'] });
  // Siebel (south) side of the range: entrance curtain wall in the corner where the wing meets it
  facade(S, XE - XD, {
    cw: [[0.25, 7.45]], win: grid(9.8, 15), piers: [14.6, 21.0, 27.4, 33.8, 40.2, 46.6, 53.0], dsp: [21.0, 46.6],
    band: true, ground: 'store', doors: [30.6], ends: ['rx', 'cx'],
  });
  // wing: east side (ribboned) and south end (brick to the eaves over a glazed ground storey)
  facade(WE, ZW - ZS, { win: [2.8, 6.0, 9.2], piers: [4.4, ZW - ZS - 0.5], band: true, ground: 'store', ends: ['cx', 'rx'] });
  facade(WS, XD, { win: grid(XD / 2 - 8.0, 6), piers: [XD / 2 - 3.2, XD / 2 + 3.2], band: false, ground: 'store', doors: [XD / 2], ends: ['cxb', 'cx'] });
  // west side, facing the Civil Engineering building
  facade(Wf, ZW, {
    win: grid(3.61, 12), piers: [8.41, 14.81, 21.21, 27.61, 34.01], dsp: [8.41, 34.01],
    band: true, ground: 'store', ends: ['cxb', 'cx'],
  });
  // corner piers (stone, full ground storey) and silver corner posts where a ribbon turns or stops
  for (const [x, z, sx, sz, rib] of [[0, 0, -1, -1, 1], [XE, 0, 1, -1, 1], [XE, ZS, 1, 1, 1], [XD, ZW, 1, 1, 1], [0, ZW, -1, 1, 1]]) {
    const xa = x - sx * 1.0, xb = x + sx * 0.1, za = z - sz * 1.0, zb = z + sz * 0.1;
    bx(Tr, Math.min(xa, xb), Math.max(xa, xb), -0.3, SB + 0.04, Math.min(za, zb), Math.max(za, zb), C.stone);
    if (rib) { const xc = x - sx * 0.2, zc = z - sz * 0.2; bx(Tr, Math.min(xc, x + sx * 0.14), Math.max(xc, x + sx * 0.14), BS, YS, Math.min(zc, z + sz * 0.14), Math.max(zc, z + sz * 0.14), C.panel); }
  }

  // ---------------------------------------------------------------- eaves: soffit, fascia, outrigger beams
  const foot = [[0, 0], [XE, 0], [XE, ZS], [XD, ZS], [XD, ZW], [0, ZW]];
  const P1 = [-OV, -OV], P2 = [XE + OV, -OV], P3 = [XE + OV, ZS + OV], P4 = [XD + OV, ZS + OV], P5 = [XD + OV, ZW + OV], P6 = [-OV, ZW + OV];
  const outl = [P1, P2, P3, P4, P5, P6];
  {
    const sh = new THREE.Shape(outl.map(([x, z]) => new V2(x, z)));
    sh.holes.push(new THREE.Path(foot.map(([x, z]) => new V2(x, z))));
    const g = new THREE.ShapeGeometry(sh); g.rotateX(Math.PI / 2); g.translate(0, YS, 0);
    // make sure it faces down
    const nrm = g.attributes.normal; if (nrm && nrm.getY(0) > 0) { const ix = g.index; for (let i = 0; i < ix.count; i += 3) { const t = ix.getX(i + 1); ix.setX(i + 1, ix.getX(i + 2)); ix.setX(i + 2, t); } g.computeVertexNormals(); }
    add(Mt, g, C.soffit);
  }
  for (let i = 0; i < 6; i++) {
    const a = outl[i], b = outl[(i + 1) % 6], L = Math.hypot(b[0] - a[0], b[1] - a[1]), t = [(b[0] - a[0]) / L, (b[1] - a[1]) / L];
    const n = [t[1], -t[0]];                                     // outward (outline runs clockwise seen from above, x east z south)
    // butt joints, no overlaps: edge 2 runs on into the re-entrant corner at P4, edges 1, 3 and 5 stop short of the
    // outer corners where the neighbouring fascia passes
    const ea = i === 1 || i === 5 ? -0.15 : 0, eb = i === 2 ? 0.15 : i === 1 || i === 3 || i === 5 ? -0.15 : 0;
    const pa = [a[0] - t[0] * ea - n[0] * 0.075, a[1] - t[1] * ea - n[1] * 0.075], pb = [b[0] + t[0] * eb - n[0] * 0.075, b[1] + t[1] * eb - n[1] * 0.075];
    beam(Mt, [pa[0], (FB + FT) / 2, pa[1]], [pb[0], (FB + FT) / 2, pb[1]], 0.15, FT - FB, C.fascia);
  }
  // outrigger beams under the soffit, every 1.6 m; jacks fill the corner squares against a diagonal beam
  const BD = 0.32, faces = [[N, XE, 'cx', 'cx'], [E, ZS, 'cx', 'cx'], [S, XE - XD, 'rx', 'cx'], [WE, ZW - ZS, 'cx', 'rx'], [WS, XD, 'cx', 'cx'], [Wf, ZW, 'cx', 'cx']];
  for (const [fr, L, e0, e1] of faces) {
    const lo = e0 === 'cx' ? -OV : 0, hi = e1 === 'cx' ? L + OV : L;
    for (let u = lo + 0.8; u < hi - 0.2; u += 1.6) {
      let a = 0, b = OV - 0.15;
      if (u < 0) a = -u; if (u > L) a = u - L;
      if (e0 === 'rx') b = Math.min(b, u - 0.1); if (e1 === 'rx') b = Math.min(b, L - u - 0.1);
      if (b - a < 0.25) continue;
      fbx(Mt, fr, u - 0.08, u + 0.08, YS - BD, YS, -b, -a, C.beam);
    }
  }
  for (const [x, z, sx, sz] of [[0, 0, -1, -1], [XE, 0, 1, -1], [XE, ZS, 1, 1], [XD, ZW, 1, 1], [0, ZW, -1, 1], [XD, ZS, 1, 1]]) {
    const r = OV - 0.15;
    beam(Mt, [x, YS - BD / 2, z], [x + sx * r, YS - BD / 2, z + sz * r], 0.2, BD, C.beam);
  }

  // ---------------------------------------------------------------- low hipped standing-seam roof
  const hm = ZS / 2 + OV, hw = XD / 2 + OV;
  const RW = [-OV + hm, ZS / 2], RE = [XE + OV - hm, ZS / 2], Sx = [XD / 2, ZW + OV - hw], Q = [XD / 2, ZS - XD / 2];
  const roofFaces = [
    { poly: [P1, P2, RE, RW], a: P1, b: P2, up: [0, 1] },
    { poly: [P2, P3, RE], a: P2, b: P3, up: [-1, 0] },
    { poly: [P3, P4, Q, RW, RE], a: P3, b: P4, up: [0, -1] },
    { poly: [P4, P5, Sx, Q], a: P4, b: P5, up: [-1, 0] },
    { poly: [P5, P6, Sx], a: P5, b: P6, up: [0, -1] },
    { poly: [P6, P1, RW, Q, Sx], a: P6, b: P1, up: [1, 0] },
  ];
  for (const f of roofFaces) {
    const hgt = (x, z) => YE + K * ((x - f.a[0]) * f.up[0] + (z - f.a[1]) * f.up[1]);
    const P = (x, z, dy = 0) => [x, hgt(x, z) + dy, z];
    const tris = THREE.ShapeUtils.triangulateShape(f.poly.map(([x, z]) => new V2(x, z)), []);
    for (const [i, j, k] of tris) tri(Mt, P(...f.poly[i]), P(...f.poly[j]), P(...f.poly[k]), [0, 1, 0], C.roof);
    // standing seams: ribs up the slope from the fascia to the hip / ridge / valley
    const L = Math.hypot(f.b[0] - f.a[0], f.b[1] - f.a[1]), e = [(f.b[0] - f.a[0]) / L, (f.b[1] - f.a[1]) / L], up = f.up;
    const n = f.poly.length;
    for (let s = 0.6; s < L - 0.3; s += 0.9) {
      const o = [f.a[0] + e[0] * s, f.a[1] + e[1] * s];
      let th = 1e9;
      for (let i = 0; i < n; i++) {
        const p = f.poly[i], q = f.poly[(i + 1) % n];
        if ((p === f.a && q === f.b)) continue;
        const ex = q[0] - p[0], ez = q[1] - p[1], den = up[0] * ez - up[1] * ex;
        if (Math.abs(den) < 1e-9) continue;
        const wx = p[0] - o[0], wz = p[1] - o[1];
        const t = (wx * ez - wz * ex) / den, v = (wx * up[1] - wz * up[0]) / den;
        if (t > 0.01 && v >= -1e-6 && v <= 1 + 1e-6) th = Math.min(th, t);
      }
      const t0 = 0.18, t1 = th - 0.12;
      if (!(t1 - t0 > 0.3)) continue;
      const at = (t, dl, dy) => P(o[0] + up[0] * t + e[0] * dl, o[1] + up[1] * t + e[1] * dl, dy);
      quad(Mt, at(t0, -0.04, 0.005), at(t1, -0.04, 0.005), at(t1, 0, 0.055), at(t0, 0, 0.055), [-e[0], 1, -e[1]], C.rib);
      quad(Mt, at(t0, 0, 0.055), at(t1, 0, 0.055), at(t1, 0.04, 0.005), at(t0, 0.04, 0.005), [e[0], 1, e[1]], C.rib);
    }
  }
  // ridge and hip caps
  {
    const H = (p, d) => [p[0], YE + K * d, p[1]];
    const pts = { P1: H(P1, 0), P2: H(P2, 0), P3: H(P3, 0), P5: H(P5, 0), P6: H(P6, 0), RW: H(RW, hm), RE: H(RE, hm), S: H(Sx, hw), Q: H(Q, hw) };
    for (const [a, b] of [['RW', 'RE'], ['P1', 'RW'], ['P2', 'RE'], ['P3', 'RE'], ['P6', 'S'], ['P5', 'S'], ['Q', 'RW'], ['S', 'Q']]) {
      const p = pts[a].slice(), q = pts[b].slice(); p[1] += 0.04; q[1] += 0.04;
      beam(Mt, p, q, 0.34, 0.1, C.cap);
    }
  }

  // ---------------------------------------------------------------- collision: the walls on the outline
  const fp = kit.footprint('w138520016');
  if (fp) kit.collidePoly(fp.outer, YS);

  // ---------------------------------------------------------------- materials and meshes
  const brick = kit.material({ color: '#664534', kind: 0, top: '#6b4838', y0: 4, y1: 18 });
  const trim = kit.material({ color: '#ffffff', kind: 2, rough: 0.8, vertexColors: true });
  const glass = kit.material({ color: '#ffffff', kind: 4, vertexColors: true });
  const metal = kit.material({ color: '#ffffff', kind: 5, rough: 0.62, metal: 0.3, vertexColors: true });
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
  group.add(kit.merge(fin(Bk), brick), kit.merge(fin(Tr), trim), kit.merge(fin(Gl), glass), kit.merge(fin(Mt), metal));
  group.rotation.y = PHI; group.position.set(OX, 0, OZ);
  return { object: group };
}
