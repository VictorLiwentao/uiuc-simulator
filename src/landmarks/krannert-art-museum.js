// Krannert Art Museum, 500 E Peabody Drive (corner of Sixth Street), modelled from photos (Wikimedia Commons
// "UIUC_Krannert_Art.JPG", CU LocalWiki "Krannert Art Museum and Kinkead Pavilion" photos 2009-2011), the museum's own
// architecture notes (kam.illinois.edu/about), the University's virtual tour, and a satellite view. OSM has no
// outline of its own for the museum: it is the east end of the Art and Design ring (w104433868, east of x -379.4),
// which campus-south.js clips off for this module.
//  - The 1961 building (Ambrose Richardson, Holabird & Root associate; a late-Mies pavilion): one tall storey of buff
//    Vermont marble panels under a thin white metal fascia and a flat roof. The south front on Peabody Drive (where
//    the reflecting pool used to be) is the brise-soleil: a row of gilded lattice screens between gold fins, set in
//    front of the gallery glass, with the museum's blue banners hanging on the fins and the Peabody entrance behind
//    the screens. Short blank marble end at the west (the little plaza and the verdigris figure of more-art.js),
//    a long blank marble end at the east, toward the Gelvin Garden. The marble lawn sign carved KRANNERT ART MUSEUM
//    stands on the forecourt.
//  - The Kinkead Pavilion (Booth/Hansen, 1988; "copper and marble", neo-Egyptian post-modern) on the north: the Bow
//    Gallery's curved north wall of dark weathered copper between white marble pilasters, with white-framed square
//    clerestory windows and tall slot windows under a deep white entablature; a square end pavilion at the west, and
//    at the east the large enclosed glass entry behind a portico of tall square white columns, facing the walk from
//    Sixth Street (the Kinkead entrance). Copper panel joints and the window rhythm are inferred from one backlit photo.
// The roof heights, fascia and membrane are inferred (satellite: dark membrane, white cornice ring on the Kinkead).
// Three meshes: stone / marble / white trim (vertex colours), glass, metal (gold screens, copper, mullions).
import { makeHall } from './hall-kit.js';
import { parkedCars } from './car-kit.js';

export const meta = { name: 'Krannert Art Museum', osm: ['w104433868'] };

export function build(kit) {
  const H = makeHall(kit);
  const { TR, GL, MT, quad, tri, fq, hq, sq, fbx, slab, bx, frame, rectFrames } = H;
  const C = {
    marble: ['#e7dfcc', '#e2d9c4', '#e9e2d1', '#ded4bf'], joint: '#c4b9a2', white: '#eeede8', whiteS: '#d9d8d2', fascia: '#f1f0ec',
    gold: '#c8a04c', goldD: '#a8843a', lattice: '#bf9845', glass: '#25313a', glassT: '#2b3b46', mull: '#3a3d3e', membrane: '#56595b',
    copper: '#5d4437', seam: '#6b4f40', conc: '#cdc8bc', navy: '#1f3a6e', wmull: '#e6e5e0', letter: '#8d877b',
  };
  // a marble wall: staggered-free grid of panels (2.4 x 1.2 m) with thin dark joints, over a face from u0..u1, y0..y1
  let pk = 0;
  const marble = (F, u0, u1, y0, y1, dep = 0) => {
    fq(TR, C.joint, F, u0, u1, y0, y1, dep + 0.012);
    const nu = Math.max(1, Math.round((u1 - u0) / 2.4)), nv = Math.max(1, Math.round((y1 - y0) / 1.2)), du = (u1 - u0) / nu, dv = (y1 - y0) / nv;
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
      const c = C.marble[(i * 7 + j * 3 + pk) % 4];
      fq(TR, c, F, u0 + i * du + (i ? 0.012 : 0), u0 + (i + 1) * du - (i < nu - 1 ? 0.012 : 0), y0 + j * dv + (j ? 0.012 : 0), y0 + (j + 1) * dv - (j < nv - 1 ? 0.012 : 0), dep);
    }
    pk++;
  };

  // ======================================================================== the 1961 building
  const X0 = -379.4, X1 = -327.0, Z0 = 577.0, Z1 = 613.05;
  const YW = 8.2, YF = 9.0;                 // marble wall top; fascia top
  const R = rectFrames(X0, X1, Z0, Z1);
  // the Peabody Drive front: marble ends, twelve screen bays, the entrance behind the tenth
  const DOOR_X = -346.0, BAY = 3.0, NB = 12;
  const S0 = (DOOR_X - X0) - BAY * 9.5;       // first screen bay (the door bay is centred on the walk from Peabody)
  const S1 = S0 + BAY * NB;
  {
    const [F, L] = R.S;
    marble(F, 0, S0, 0, YW); marble(F, S1, L, 0, YW);
    // the bay: glass wall 1.6 m back, a pale floor and a white soffit; returns in marble at both ends
    const GD = 1.6;
    sq(TR, C.marble[1], F, S0, 0, YW, 0, GD, 1); sq(TR, C.marble[2], F, S1, 0, YW, 0, GD, -1);
    hq(TR, C.conc, F, S0, S1, 0.04, -0.3, GD, 1);
    hq(TR, C.whiteS, F, S0, S1, YW, -1.0, GD, -1);
    fq(GL, C.glass, F, S0, S1, 0.04, YW, GD);
    for (let u = S0; u <= S1 + 0.01; u += 1.5) fbx(MT, C.mull, F, u - 0.04, u + 0.04, 0.04, YW, GD - 0.08, GD);
    for (const y of [3.0, 6.0]) fbx(MT, C.mull, F, S0, S1, y - 0.04, y + 0.04, GD - 0.08, GD);
    for (let k = 0; k < NB; k++) {
      const u0 = S0 + k * BAY, u1 = u0 + BAY, door = k === 9;
      // the gilded lattice screen between the fins: a frame and two crossing sets of thin bars (a diamond trellis)
      const a = u0 + 0.08, b = u1 - 0.08, y0 = door ? 3.25 : 0.35, y1 = YW - 0.25, D = 0.12;
      fbx(MT, C.gold, F, a, b, y0 - 0.08, y0, D - 0.03, D + 0.03); fbx(MT, C.gold, F, a, b, y1, y1 + 0.08, D - 0.03, D + 0.03);
      const sp = 0.34, w = 0.024, n = F.n;
      for (const s of [1, -1]) {
        // bars along u - s*y = c, clipped to the panel
        for (let c = (s > 0 ? a - y1 : a + y0) + sp / 2; c < (s > 0 ? b - y0 : b + y1); c += sp) {
          const pts = [];
          // intersections with the four edges
          for (const y of [y0, y1]) { const u = c + s * y; if (u >= a - 1e-6 && u <= b + 1e-6) pts.push([u, y]); }
          for (const u of [a, b]) { const y = (u - c) * s; if (y > y0 + 1e-6 && y < y1 - 1e-6) pts.push([u, y]); }
          if (pts.length < 2) continue;
          const [p, q] = pts;
          const L2 = Math.hypot(q[0] - p[0], q[1] - p[1]); if (L2 < 0.05) continue;
          const ou = -(q[1] - p[1]) / L2 * w, oy = (q[0] - p[0]) / L2 * w;
          for (const dd of [D, D + 0.02]) {
            const A = F.P(p[0] - ou, p[1] - oy, dd), B = F.P(q[0] - ou, q[1] - oy, dd), Cc = F.P(q[0] + ou, q[1] + oy, dd), Dd = F.P(p[0] + ou, p[1] + oy, dd);
            quad(MT, C.lattice, A, B, Cc, Dd, dd === D ? n : [-n[0], 0, -n[2]]);
          }
        }
      }
      if (door) {   // the Peabody entrance: a bronze-framed glass door pair under the lattice, a flat stone threshold
        fq(GL, C.glassT, F, u0 + 0.3, u1 - 0.3, 0.04, 3.1, GD - 0.12);
        fbx(MT, C.mull, F, u0 + 0.3, u1 - 0.3, 3.0, 3.15, GD - 0.2, GD - 0.1);
        for (const u of [u0 + 0.3, (u0 + u1) / 2, u1 - 0.3]) fbx(MT, C.mull, F, u - 0.06, u + 0.06, 0.04, 3.1, GD - 0.2, GD - 0.1);
        for (const u of [(u0 + u1) / 2 - 0.35, (u0 + u1) / 2 + 0.35]) fbx(MT, '#c9c6bd', F, u - 0.02, u + 0.02, 0.9, 2.0, GD - 0.28, GD - 0.2);
        hq(TR, '#bdb7aa', F, u0 - 0.6, u1 + 0.6, 0.06, -3.0, GD, 1);
      }
    }
    // gold fins between the bays, standing proud of the screens
    for (let k = 0; k <= NB; k++) { const u = S0 + k * BAY; fbx(MT, C.goldD, F, u - 0.08, u + 0.08, 0.2, YW, -0.55, 0.3); fbx(MT, C.gold, F, u - 0.05, u + 0.05, 0.2, YW, -0.6, -0.55); }
    // the blue banners on the fins east of the plaza (plain navy, a pale hem)
    for (const k of [2, 3, 4, 5, 6, 7, 8]) {
      const u = S0 + k * BAY;
      fbx(MT, C.navy, F, u - 0.34, u + 0.34, 3.4, 7.7, -0.72, -0.68);
      fbx(MT, '#d7dde6', F, u - 0.34, u + 0.34, 3.35, 3.45, -0.73, -0.67);
      fbx(MT, '#8b8f93', F, u - 0.4, u + 0.4, 7.7, 7.76, -0.74, -0.62);
    }
  }
  // the other faces: blank marble (north only where the Kinkead does not cover it; on the west the low Link Gallery,
  // campus-south.js, comes up to it)
  { const [F] = R.E; marble(F, 0, Z1 - 575.5, 0, YW); }
  { const [F, L] = R.N; marble(F, L - (-366.2 - X0), L, 0, YW); }
  { const [F, L] = R.W; marble(F, 0, L, 0, YW); }
  // a service door pair on the east face (toward the lot), under a plain steel lintel
  { const [F] = R.E; const u = 9.0; fq(MT, '#5d6062', F, u - 1.0, u + 1.0, 0.04, 2.6, 0.08); fbx(MT, '#7c7f80', F, u - 1.15, u + 1.15, 2.6, 2.75, -0.03, 0.08); }
  // fascia: a white metal band round the top, deeper over the Peabody front, soffit under the overhang
  {
    const ring = [[X0, Z0], [X1, Z0], [X1, Z1], [X0, Z1]];
    const out = [[X0 - 0.35, Z0 - 0.35], [X1 + 0.35, Z0 - 0.35], [X1 + 0.35, Z1 + 1.0], [X0 - 0.35, Z1 + 1.0]];
    H.ext(TR, C.fascia, out, YW, YF, [kit.offset(ring, -0.3)]);
    quad(TR, C.whiteS, [out[3][0], YW + 0.01, Z1], [out[2][0], YW + 0.01, Z1], [out[2][0], YW + 0.01, out[2][1]], [out[3][0], YW + 0.01, out[3][1]], [0, -1, 0]);
    // a thin reveal line along the fascia
    for (const [F, L] of Object.values(R)) fbx(TR, C.whiteS, F, -0.3, L + 0.3, YW + 0.42, YW + 0.47, F === R.S[0] ? -1.03 : -0.38, F === R.S[0] ? -0.99 : -0.34);
    H.ext(TR, C.membrane, kit.offset(ring, -0.3), YW + 0.2, YF - 0.15);
    // rooftop: two air handlers, roof hatches and a vent run (the satellite shows a plain dark roof)
    H.rtu(-372, 584, 3.2, 2.2, YF - 0.15, 1.5, '#b9bcbc'); H.rtu(-335, 586, 2.6, 2.0, YF - 0.15, 1.3, '#b9bcbc');
    for (const [x, z] of [[-360, 596], [-348, 596], [-354, 604]]) bx(TR, '#a9abab', x - 0.6, x + 0.6, YF - 0.15, YF + 0.35, z - 0.6, z + 0.6);
    H.beam(MT, '#9fa3a4', [-372, YF + 0.35, 585.5], [-372, YF + 0.35, 600], 0.6, 0.6);
  }

  // ======================================================================== the Kinkead Pavilion (1988)
  const YK = 6.6, YKT = 8.4, YP = 9.2;      // copper wall top / bow entablature top / end pavilions
  // the Bow Gallery's north wall: a smooth curve through the OSM bow points
  const bowPts = [[-357.8, 565.5], [-346.6, 562.4], [-335.6, 561.7], [-323.6, 563.5], [-318.4, 565.2]];
  const curve = new kit.THREE.CatmullRomCurve3(bowPts.map(([x, z]) => new kit.THREE.Vector3(x, 0, z)), false, 'centripetal');
  const bow = curve.getSpacedPoints(14).map(v => [v.x, v.z]);
  // per segment frames (outward = north side); arc length positions
  const segs = []; let s = 0;
  for (let i = 0; i < bow.length - 1; i++) {
    const a = bow[i], b = bow[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const tx = (b[0] - a[0]) / L, tz = (b[1] - a[1]) / L;
    // walking west -> east along the north side, the outside (north) is on the left: n = (tz, -tx)
    segs.push({ F: frame(a[0], a[1], tz, -tx), L, s0: s }); s += L;
  }
  const SL = s;
  const at = (sv) => { for (const g of segs) if (sv <= g.s0 + g.L + 1e-6) return { g, u: sv - g.s0 }; const g = segs[segs.length - 1]; return { g, u: g.L }; };
  // features along the bow (arc length from the west end): white pilasters, square clerestory windows, tall slots
  const feats = [];
  for (const t of [0.0, 0.33, 0.66, 1.0]) feats.push({ s: t * SL, k: 'pil' });
  for (const t of [0.09, 0.42, 0.75]) feats.push({ s: t * SL, k: 'sq' });
  for (const t of [0.17, 0.25, 0.5, 0.58, 0.83, 0.91]) feats.push({ s: t * SL, k: t === 0.17 || t === 0.5 || t === 0.83 ? 'tall' : 'sq' });
  for (const g of segs) {
    const { F, L } = g;
    fq(MT, C.copper, F, 0, L, 0.7, YK, 0);
    for (let u = 0.45; u < L; u += 0.9) fbx(MT, C.seam, F, u - 0.03, u + 0.03, 0.7, YK, -0.04, 0);
    // marble base course, the entablature (frieze, a projecting cornice), the soffit line
    slab(TR, C.marble[0], F, -0.02, L + 0.02, 0, 0.7, -0.1, 0);
    slab(TR, C.white, F, -0.02, L + 0.02, YK, YKT - 0.45, -0.18, 0, true);
    slab(TR, C.whiteS, F, -0.02, L + 0.02, YK + 0.35, YK + 0.42, -0.24, -0.18);
    slab(TR, C.white, F, -0.05, L + 0.05, YKT - 0.45, YKT, -0.55, 0, true);
  }
  for (const f of feats) {
    const { g, u } = at(f.s), F = g.F;
    if (f.k === 'pil') { slab(TR, C.white, F, Math.max(-0.4, u - 0.45), Math.min(g.L + 0.4, u + 0.45), 0, YK, -0.3, 0); continue; }
    if (f.k === 'sq') {
      fq(GL, C.glass, F, u - 0.55, u + 0.55, 4.55, 5.65, -0.02);
      for (const [a0, a1, b0, b1] of [[-0.85, 0.85, 4.25, 4.55], [-0.85, 0.85, 5.65, 5.95], [-0.85, -0.55, 4.55, 5.65], [0.55, 0.85, 4.55, 5.65]]) slab(TR, C.white, F, u + a0, u + a1, b0, b1, -0.14, 0);
      continue;
    }
    fq(GL, C.glass, F, u - 0.45, u + 0.45, 1.2, 5.65, -0.02);
    fbx(MT, C.wmull, F, u - 0.45, u + 0.45, 3.4, 3.48, -0.05, -0.02);
    for (const [a0, a1, b0, b1] of [[-0.75, 0.75, 0.9, 1.2], [-0.75, 0.75, 5.65, 5.95], [-0.75, -0.45, 1.2, 5.65], [0.45, 0.75, 1.2, 5.65]]) slab(TR, C.white, F, u + a0, u + a1, b0, b1, -0.14, 0);
  }
  // the bow roof: membrane from the curve back to the 1961 building
  {
    const roof = [...bow, [-318.4, 575.5], [-357.8, 577.0]];
    H.ext(TR, C.membrane, roof, YKT - 0.6, YKT - 0.2);
    H.rtu(-340, 570.5, 3.0, 2.0, YKT - 0.2, 1.3, '#b9bcbc');
  }
  // the end pavilions: square blocks, copper between white corner pilasters, the deeper entablature
  const pavilion = (x0, x1, z0, z1, faces, glassy) => {
    const RF = rectFrames(x0, x1, z0, z1);
    for (const key of faces) {
      const [F, L] = RF[key];
      if (!glassy) {
        fq(MT, C.copper, F, 0, L, 0.7, YK + 0.4, 0);
        for (let u = 0.45; u < L; u += 0.9) fbx(MT, C.seam, F, u - 0.03, u + 0.03, 0.7, YK + 0.4, -0.04, 0);
        slab(TR, C.marble[0], F, -0.02, L + 0.02, 0, 0.7, -0.1, 0);
        for (const u of [0.55, L - 0.55]) slab(TR, C.white, F, u - 0.55, u + 0.55, 0, YK + 0.4, -0.3, 0);
        if (L > 12) slab(TR, C.white, F, L / 2 - 0.45, L / 2 + 0.45, 0, YK + 0.4, -0.3, 0);
      }
      slab(TR, C.white, F, -0.3, L + 0.3, YK + 0.4, YP - 0.5, -0.3, 0.012, true);
      slab(TR, C.whiteS, F, -0.3, L + 0.3, YK + 0.8, YK + 0.87, -0.36, -0.3);
      slab(TR, C.white, F, -0.6, L + 0.6, YP - 0.5, YP, -0.7, 0, true);
    }
    H.ext(TR, C.membrane, kit.offset([[x0, z0], [x1, z0], [x1, z1], [x0, z1]], -0.2), YP - 0.6, YP - 0.25);
    return RF;
  };
  // west pavilion (OSM -366.2..-357.8, z 560.8..577)
  pavilion(-366.2, -357.8, 560.8, 577.0, ['N', 'W', 'E'], false);
  // east: the glass entry behind its portico (OSM -318.5..-310.1, z 560.4..576.2), and the low copper wall on its
  // south side, east of the 1961 building
  {
    const x0 = -318.5, x1 = -310.1, z0 = 560.4, z1 = 575.5;
    const RF = pavilion(x0, x1, z0, z1, ['N', 'E', 'W'], true); void RF;
    // the glass box, set 1.1 m back behind the column line, white mullions on a 1.4 m grid
    const gx0 = x0 + 0.4, gx1 = x1 - 1.1, gz0 = z0 + 1.1, gz1 = z1 - 0.4;
    const G = rectFrames(gx0, gx1, gz0, gz1);
    for (const key of ['N', 'E', 'W']) {
      let [F, L] = G[key];
      if (key === 'W') L = 565.8 - gz0;          // only north of the bow is the west side open
      fq(GL, C.glassT, F, 0, L, 0.04, YK + 0.4, 0);
      for (let u = 0; u <= L + 0.01; u += L / Math.round(L / 1.4)) fbx(MT, C.wmull, F, u - 0.05, u + 0.05, 0.04, YK + 0.4, -0.08, 0);
      for (const y of [2.7, 4.9]) fbx(MT, C.wmull, F, 0, L, y - 0.05, y + 0.05, -0.08, 0);
    }
    // the soffit over the portico and the paving under it
    quad(TR, C.whiteS, [x0, YK + 0.4, z0], [x1, YK + 0.4, z0], [x1, YK + 0.4, z1], [x0, YK + 0.4, z1], [0, -1, 0]);
    H.hpave(TR, C.conc, x0, x1 + 0.8, z0, z1, 0.05);
    // the Kinkead doors: on the east glass, facing the walk from Sixth Street (z 569)
    {
      const [F] = G.E, u = 569 - gz0;
      fq(GL, '#33444f', F, u - 1.4, u + 1.4, 0.04, 2.6, -0.1);
      for (const du of [-1.4, 0, 1.4]) fbx(MT, '#8d9192', F, u + du - 0.06, u + du + 0.06, 0.04, 2.6, -0.16, -0.1);
      fbx(MT, '#8d9192', F, u - 1.4, u + 1.4, 2.55, 2.7, -0.16, -0.1);
    }
    // tall square white columns at the corners and along the east front
    for (const [cx, cz] of [[x0 + 0.45, z0 + 0.45], [x1 - 0.45, z0 + 0.45], [x1 - 0.45, z1 - 0.45], [x1 - 0.45, z0 + 0.45 + (z1 - z0 - 0.9) / 3], [x1 - 0.45, z0 + 0.45 + (z1 - z0 - 0.9) * 2 / 3]]) {
      bx(TR, C.white, cx - 0.42, cx + 0.42, 0, YK + 0.4, cz - 0.42, cz + 0.42);
      bx(TR, C.whiteS, cx - 0.5, cx + 0.5, 0, 0.35, cz - 0.5, cz + 0.5);
      bx(TR, C.whiteS, cx - 0.5, cx + 0.5, YK + 0.1, YK + 0.4, cz - 0.5, cz + 0.5);
    }
    // the south face of the Kinkead east of the 1961 building: copper with a white base and entablature
    const F = frame(-310.1, 575.5, 0, 1), L = -310.1 - -327.0;
    const Fs = frame(-327.0, 575.5, 0, 1);
    fq(MT, C.copper, Fs, 0, L - 8.4, 0.7, YK, 0);
    for (let u = 0.45; u < L - 8.4; u += 0.9) fbx(MT, C.seam, Fs, u - 0.03, u + 0.03, 0.7, YK, -0.04, 0);
    slab(TR, C.marble[0], Fs, 0, L - 8.4, 0, 0.7, -0.1, 0);
    slab(TR, C.white, Fs, 0, L - 8.4, YK, YKT, -0.3, 0);
    fq(GL, C.glassT, Fs, L - 8.4, L, 0.04, YK + 0.4, 1.1);
    for (let u = L - 8.4; u <= L + 0.01; u += 1.4) fbx(MT, C.wmull, Fs, u - 0.05, u + 0.05, 0.04, YK + 0.4, 1.02, 1.1);
    slab(TR, C.white, Fs, L - 8.7, L + 0.3, YK + 0.4, YP - 0.5, -0.3, 0.012, true);
    slab(TR, C.white, Fs, L - 9.0, L + 0.6, YP - 0.5, YP, -0.7, 0, true);
    void F;
    // the dark service door in the copper wall
    fq(MT, '#3f4244', Fs, 3.0, 4.8, 0.04, 2.5, -0.01);
  }
  // the short wall where the bow meets the west pavilion and the 1961 building: the bow's ends close against the
  // pavilions; the Kinkead's west face north of the 1961 building
  {
    const [F, L] = R.N; void F; void L;
  }

  // ======================================================================== the forecourt on Peabody Drive
  {
    // a pale concrete apron along the front, a wider landing at the entrance
    H.hpave(TR, '#cfcac0', X0 + 4.6, X1, Z1, Z1 + 2.2, 0.03);
    H.hpave(TR, '#c8c2b6', DOOR_X - 3.2, DOOR_X + 3.2, Z1 + 2.2, Z1 + 4.4, 0.03);
    // the carved marble lawn sign, east of the verdigris figure on its plinth (more-art.js)
    const sx0 = -375.3, sx1 = -367.3, sz = 619.6;
    bx(TR, C.marble[2], sx0, sx1, 0, 1.35, sz - 0.45, sz + 0.45);
    bx(TR, C.marble[0], sx0 - 0.03, sx1 + 0.03, 1.35, 1.42, sz - 0.48, sz + 0.48);
    for (let x = sx0 + 2.0; x < sx1; x += 2.0) bx(TR, C.joint, x - 0.006, x + 0.006, 0.02, 1.35, sz + 0.448, sz + 0.452);
    const FS = frame(sx0, sz + 0.45, 0, 1);
    H.letters(TR, C.letter, FS, 'KRANNERT ART MUSEUM', (sx1 - sx0) / 2, 0.55, 0.3, 0, 0.012);
    kit.collideBox((sx0 + sx1) / 2, sz, sx1 - sx0, 0.9, 0, 1.42);
    // gravel strip in front of the screens, where the reflecting pool was
    H.hpave(TR, '#b7b0a3', X0 + S0, X0 + S1, Z1 + 2.2, Z1 + 3.0, 0.02);
  }
  // planting: a clipped hedge along the bow, two spruces by the glass entry, grasses along the Peabody front
  {
    for (let i = 1; i < bow.length - 1; i++) { const [x, z] = bow[i]; kit.shrub(x, 0, z - 1.4, 1.0, 2.0, [0.8, 0.9, 0.82]); }
    kit.tree(-321.5, 0, 557.5, 7.5, 'conifer'); kit.tree(-352.0, 0, 557.0, 8.5, 'conifer');
    for (let x = X0 + 6; x < X0 + S0 + BAY * 2; x += 1.8) kit.shrub(x, 0, Z1 + 3.4, 1.4, 1.2, [1.15, 1.05, 0.7]);
    for (let x = X0 + S1 + 1.5; x < X1 - 1; x += 1.6) kit.shrub(x, 0, Z1 + 1.6, 0.8, 1.3, [1.0, 1.08, 0.86]);
  }

  // ======================================================================== Lot E19, the museum's lot on Sixth Street
  // From the air it was a bare dark square beside the museum. The satellite view shows a pale concrete lot (ground.js
  // draws it as concrete with its aisles and painted stall rows) with a north row, a double row on the island and a
  // south row under the trees, well filled on a weekday; crabapples in red leaf along its north edge, big shade trees
  // on its east and south sides. The cars stand in ground.js's stall rows (LOT_ROWS, 2.7 m stalls).
  const lotCars = [];
  {
    let sd = 1907; const rnd = () => ((sd = (sd * 1664525 + 1013904223) >>> 0) / 4294967296);
    const rows = [[-310.4, 598.1, 11, 0.85], [-307.7, 612.05, 8, 0.7], [-307.7, 617.55, 8, 0.7], [-310.4, 631.4, 11, 0.6]];
    for (const [x0, z, n, fill] of rows) for (let i = 0; i < n; i++) if (rnd() < fill) lotCars.push({ x: x0 + 2.7 * (i + 0.5) + (rnd() - 0.5) * 0.25, z: z + (rnd() - 0.5) * 0.3, ang: Math.PI / 2 });
    for (const [x, z] of [[-318.5, 589.5], [-310.0, 590.5], [-301.5, 589.5]]) kit.tree(x, 0, z, 6.0, 'orn');
    for (const [x, z, h] of [[-274.8, 604.0, 13], [-275.2, 621.0, 14], [-289.5, 637.8, 12], [-317.6, 623.0, 11]]) kit.tree(x, 0, z, h, 'maple');
  }
  const object = H.finish({ roofKind: 2 });
  const pc = parkedCars(kit, lotCars, { seed: 19 }); if (pc) object.add(pc.mesh);
  return { object };
}
