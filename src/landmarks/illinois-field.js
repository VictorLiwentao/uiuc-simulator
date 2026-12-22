// Illinois Field's playing field: the diamond, the outfield wall, the foul fences, the backstop netting, the dugouts,
// the foul poles, the light towers and the scoreboard. Not a landmark module: campus-fill-south.js calls it next to the
// grandstand and press box it already draws, so it shares that module's buckets and adds no draw calls.
//
// Sources: Esri World Imagery (home plate, the mound, the skinned arc, the wall line, the warning track, the dugout
// roofs, the light-tower shadows, the scoreboard); a Commons photo from the first-base stands (Illinois Field
// Champaign IL.jpg: brick-red clay-coloured turf on the infield arc, base paths and warning track, bright green
// FieldTurf, a navy padded outfield wall, black chain-link foul fences with orange top padding, tall light towers,
// the scoreboard in left-centre); Wikipedia and fightingillini.com (FieldTurf over the whole field but the mound since
// 2007, replaced in 2020; 330 ft down the lines, 370 in the alleys, 400 to centre; lights since 1999). The 2026
// $5 million gift (announced 25 June 2026) pays for more seats down both lines and larger rebuilt dugouts, due by the
// 2027 season; the field is drawn as it plays now.
//
import { makeDecals } from './ground-decal.js';

// Frame: home plate at HP; the third-base line runs due north (-z) and the first-base line due east (+x), as on the
// satellite. Local (a, b): a along the first-base line, b along the third-base line, so world = (HPx + a, HPz - b).
const HP = [-237.8, 1181.9];
const FT = 0.3048;

// Returns the ground decal mesh for the caller to add to its object.
export function drawDiamond(kit, H, Q) {
  const { TR, MT } = H;
  const W = (a, b) => [HP[0] + a, HP[1] - b];
  const C = {
    clay: '#a44a32', clayD: '#8d3f2b', white: '#f1f1ec', navy: '#1d2c4c', navyD: '#17233d', orange: '#e05a26',
    black: '#1b1d20', yellow: '#efc232', steel: '#8b9096', conc: '#bdb7ab', board: '#15181c', lamp: '#e9ecef',
  };
  // everything flat on the ground goes in one decal mesh (see ground-decal.js); the rest shares the module's buckets
  const D = makeDecals(kit);
  const drape = D.poly, tri = D.tri;
  const line = (c, p, q, w, y = 0.11) => D.line(c, p, q, w, y);
  const disc = (c, a, b, r, y, seg = 18) => { const [x, z] = W(a, b); D.disc(c, x, z, r, y, seg); };
  // a vertical frame on a world segment, facing the side 'toward' (x, z)
  const segFrame = (p, q, toward) => {
    let a = p, b = q; const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    let dx = (b[0] - a[0]) / L, dz = (b[1] - a[1]) / L, nx = -dz, nz = dx;
    if ((toward[0] - a[0]) * nx + (toward[1] - a[1]) * nz < 0) { [a, b] = [b, a]; dx = -dx; dz = -dz; nx = -nx; nz = -nz; }
    return { F: H.frame(a[0], a[1], nx, nz), L };
  };

  // ------------------------------------------------------------------ the outline of the playing field
  // the outfield wall: down the left-field line along z 1080.5, a 40 m round corner through centre field, back down
  // the right-field line along x -140.1 (both lines read off the satellite: about 332 ft and 320 ft, 405 ft to centre)
  const WZ = 1080.5, WX = -140.1, R = 40;
  const wall = [[-245.4, WZ]];
  for (let i = 0; i <= 12; i++) { const t = -Math.PI / 2 + (i / 12) * Math.PI / 2; wall.push([WX - R + Math.cos(t) * R, WZ + R + Math.sin(t) * R]); }
  wall.push([WX, 1182.5]);
  // the foul side, home round to the start: the right-field corner, the fence along the first-base side, the first-base
  // dugout front, the backstop along the grandstand's front, the third-base side down to the left-field corner
  // (on the third-base side the fence keeps east of the footway that cuts the left-field corner)
  // (on the first-base side the fence keeps north of the footway from the stands to Fourth Street, so foul ground
  // narrows toward the right-field corner)
  const foul = [[-170.0, 1183.6], [-211.0, 1192.0], [-214.6, 1191.2], [-231.1, 1191.2], [-240.5, 1191.4], [-247.2, 1187.3], [-251.7, 1182.5], [-251.7, 1138.6], [-245.4, 1104.0]];
  const field = wall.concat(foul);
  // ------------------------------------------------------------------ ground: warning track, infield skin, plate area
  // the track runs 4.3 m wide inside the wall and the fences; where the first-base side's foul ground narrows it is
  // kept off the foul line (the inset is taken from a copy of the outline with that side pushed out)
  {
    const FL = HP[1] + 0.35, mod = wall.slice(0, -1).concat([[WX, FL + 4.3], [-181.5, FL + 4.3], [-211.0, 1192.0]], foul.slice(2));
    drape(C.clay, field, 0.085, [kit.offset(mod, -4.3)], 6);
  }
  // the skinned arc: 95 ft from the front of the mound, the base paths 3 ft either side of the lines, the infield
  // grass square left as turf
  const M = 18.44 / Math.SQRT2 - 0.46 / Math.SQRT2;     // mound centre, (M, M)
  const RA = 95 * FT, BP = 90 * FT, pw = 0.92;
  const skin = [[3.0, -pw], [M + Math.sqrt(RA * RA - (M + pw) ** 2), -pw]];
  {
    const t0 = Math.atan2(-pw - M, Math.sqrt(RA * RA - (M + pw) ** 2)), t1 = Math.PI / 2 - t0;
    for (let i = 1; i < 24; i++) { const t = t0 + (t1 - t0) * i / 24; skin.push([M + Math.cos(t) * RA, M + Math.sin(t) * RA]); }
  }
  skin.push([-pw, M + Math.sqrt(RA * RA - (M + pw) ** 2)], [-pw, 3.0]);
  const grass = [[2.6, pw], [BP - pw, pw], [BP - pw, BP - pw - 3.2], [BP - pw - 3.2, BP - pw], [pw, BP - pw], [pw, 2.6]];
  drape(C.clay, skin.map(([a, b]) => W(a, b)), 0.09, [grass.map(([a, b]) => W(a, b))], 5);
  disc(C.clay, 0.2, 0.2, 13 * FT, 0.1, 22);                                     // the plate circle
  for (const [a, b] of [[-8.5, 5.5], [5.5, -8.5]]) disc(C.clayD, a, b, 2.5 * FT, 0.1, 12);   // on-deck circles
  // the mound: clay, raised ten inches, a white rubber
  { const [x, z] = W(M, M); H.cyl(TR, C.clay, 1.1, 9 * FT, 0.25, x, 0, z, 16); kit.collideCircle(x, z, 2.0, 0.25); }
  {
    const c = W(18.44 / Math.SQRT2, 18.44 / Math.SQRT2), ux = Math.SQRT1_2, uz = Math.SQRT1_2;   // along the first/third line square
    const hw = 0.305, hd = 0.076;
    H.quad(TR, C.white, [c[0] - ux * hw - ux * hd, 0.265, c[1] - uz * hw + uz * hd], [c[0] + ux * hw - ux * hd, 0.265, c[1] + uz * hw + uz * hd],
      [c[0] + ux * hw + ux * hd, 0.265, c[1] + uz * hw - uz * hd], [c[0] - ux * hw + ux * hd, 0.265, c[1] - uz * hw - uz * hd], [0, 1, 0]);
  }
  // home plate and the bases
  { const pent = [[0, 0], [0.305, 0], [0.458, 0.153], [0.153, 0.458], [0, 0.305]].map(([a, b]) => { const [x, z] = W(a, b); return [x, 0.12, z]; });
    tri(C.white, pent[0], pent[1], pent[2]); tri(C.white, pent[0], pent[2], pent[3]); tri(C.white, pent[0], pent[3], pent[4]); }
  for (const [a, b] of [[BP - 0.19, 0.19], [BP, BP], [0.19, BP - 0.19]]) { const [x, z] = W(a, b); H.bx(TR, C.white, x - 0.19, x + 0.19, 0.09, 0.17, z - 0.19, z + 0.19); }
  // foul lines to the poles, the batter's boxes, the coaches' boxes
  const LFP = [HP[0], WZ], RFP = [WX, HP[1]];
  line(C.white, W(0.43, 0), RFP, 0.1); line(C.white, W(0, 0.43), LFP, 0.1);
  {
    const k = Math.SQRT1_2, cx = 0.23, box = (s) => {
      // 4 ft x 6 ft, its near edge 6 in off the plate, centred on the plate's middle along the pitching line
      const o = s * (0.215 + 0.152 + 0.61), pt = (along, across) => W(cx + along * k + (o + across) * k, cx + along * k - (o + across) * k);
      const c = [pt(-0.915, -0.61), pt(0.915, -0.61), pt(0.915, 0.61), pt(-0.915, 0.61)];
      for (let i = 0; i < 4; i++) line(C.white, c[i], c[(i + 1) % 4], 0.07, 0.115);
    };
    box(1); box(-1);
    // coaches' boxes: 20 ft by 10 ft, 15 ft off the line, level with the base
    for (const [a0, a1, b0, b1] of [[BP - 6.1, BP, -7.65, -4.6], [-7.65, -4.6, BP - 6.1, BP]]) {
      const c = [W(a0, b0), W(a1, b0), W(a1, b1), W(a0, b1)];
      for (let i = 0; i < 4; i++) line(C.white, c[i], c[(i + 1) % 4], 0.07, 0.1);
    }
  }

  // ------------------------------------------------------------------ the padded outfield wall and its distances
  const toHome = W(0, 0);
  let run = 0; const wallFrames = [];
  for (let i = 0; i + 1 < wall.length; i++) {
    const { F, L } = segFrame(wall[i], wall[i + 1], [toHome[0] + 30, toHome[1] - 30]);
    H.fbx(TR, C.navy, F, 0, L, 0, 2.45, 0, 0.35);
    H.fbx(TR, C.orange, F, -0.02, L + 0.02, 2.45, 2.6, -0.03, 0.38);
    for (let u = 1.5; u < L - 0.3; u += 1.5) H.fq(TR, C.navyD, F, u - 0.025, u + 0.025, 0.06, 2.42, -0.01);   // pad seams
    // a black windscreen on posts above the wall
    H.fq(MT, C.black, F, 0, L, 2.6, 4.2, 0.3); H.bq(MT, C.black, F, 0, L, 2.6, 4.2, 0.31);
    for (let u = 0; u <= L + 0.01; u += Math.max(L / Math.ceil(L / 4.5), 0.5)) { const p = F.P(u, 0, 0.32); H.bx(MT, C.black, p[0] - 0.04, p[0] + 0.04, 2.4, 4.3, p[2] - 0.04, p[2] + 0.04); }
    const m = [(wall[i][0] + wall[i + 1][0]) / 2, (wall[i][1] + wall[i + 1][1]) / 2], dx = wall[i + 1][0] - wall[i][0], dz = wall[i + 1][1] - wall[i][1];
    kit.collideBox(m[0], m[1], L, 0.5, Math.atan2(dz, dx), 4.2);
    wallFrames.push({ F, L, a: wall[i], b: wall[i + 1] }); run += L;
  }
  // the distances: at the poles, in the alleys and to centre, by angle from the third-base line
  for (const [deg, txt] of [[4, '330'], [22.5, '370'], [45, '400'], [67.5, '370'], [86, '330']]) {
    const t = deg * Math.PI / 180, dir = [Math.sin(t), -Math.cos(t)];
    for (const w of wallFrames) {
      // where the ray from home meets this wall piece
      const ex = w.b[0] - w.a[0], ez = w.b[1] - w.a[1], den = dir[0] * ez - dir[1] * ex; if (Math.abs(den) < 1e-6) continue;
      const qx = w.a[0] - toHome[0], qz = w.a[1] - toHome[1], s = (qx * ez - qz * ex) / den, r = (qx * dir[1] - qz * dir[0]) / den;
      if (s <= 0 || r < -0.01 || r > 1.01) continue;
      const P = [toHome[0] + dir[0] * s, toHome[1] + dir[1] * s], u = (P[0] - w.F.px) * w.F.d[0] + (P[1] - w.F.pz) * w.F.d[2];
      Q.text(TR, C.white, w.F, txt, Math.min(Math.max(u, 1.6), w.L - 1.6), 0.7, 1.05, -0.02, 0.03);
      break;
    }
  }
  // foul poles, yellow, with the screen on the fair side
  // (each just behind the wall; the screen is a two-sided fin on the fair side, parallel to the wall)
  for (const [x, z, n, u0, u1] of [[LFP[0], WZ - 0.6, [0, 1], 0.12, 0.8], [WX + 0.6, RFP[1], [-1, 0], -0.8, -0.12]]) {
    H.cyl(MT, C.yellow, 0.14, 0.2, 21, x, 0, z, 8); kit.collideCircle(x, z, 0.25, 21);
    const F = H.frame(x, z, n[0], n[1]), B = H.frame(x, z, -n[0], -n[1]);
    H.fq(MT, C.yellow, F, u0, u1, 4.4, 18.5, 0); H.fq(MT, C.yellow, B, -u1, -u0, 4.4, 18.5, 0);
  }

  // ------------------------------------------------------------------ the foul fences: black chain link, orange top pad
  const fence = (pts, h = 1.3) => {
    for (let i = 0; i + 1 < pts.length; i++) {
      const p = pts[i], q = pts[i + 1], L = Math.hypot(q[0] - p[0], q[1] - p[1]); if (L < 0.3) continue;
      const n = Math.max(1, Math.round(L / 3)), ux = (q[0] - p[0]) / L, uz = (q[1] - p[1]) / L;
      for (let k = 0; k <= n; k++) { const s = L * k / n, x = p[0] + ux * s, z = p[1] + uz * s; H.bx(MT, C.black, x - 0.04, x + 0.04, 0, h, z - 0.04, z + 0.04); }
      H.beam(TR, C.orange, [p[0], h + 0.05, p[1]], [q[0], h + 0.05, q[1]], 0.12, 0.14);
      // the mesh: a dark see-through band, drawn as close horizontal wires
      for (let y = 0.15; y < h; y += 0.28) H.beam(MT, C.black, [p[0], y, p[1]], [q[0], y, q[1]], 0.018, 0.018);
      kit.collideBox((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, L, 0.15, Math.atan2(uz, ux), h + 0.1);
    }
  };
  fence([[-245.4, WZ], [-245.4, 1104.0], [-251.7, 1138.6], [-251.7, 1156.8]]);   // third-base side, to the dugout
  fence([[-251.7, 1170.9], [-251.7, 1182.5]]);
  fence([[WX, 1182.5], [-170.0, 1183.6], [-211.0, 1192.0], [-214.6, 1191.2]]);   // first-base side, to its dugout
  // backstop netting on tall black poles along the grandstand's front, behind the plate
  {
    const bs = [[-251.7, 1176.0], [-251.7, 1182.5], [-247.2, 1187.3], [-240.5, 1191.4], [-231.1, 1191.2]], NH = 9.5;
    for (const [x, z] of bs) { H.cyl(MT, C.black, 0.12, 0.16, NH + 0.3, x, 0, z, 8); kit.collideCircle(x, z, 0.2, NH); }
    for (let i = 0; i + 1 < bs.length; i++) {
      const p = bs[i], q = bs[i + 1], L = Math.hypot(q[0] - p[0], q[1] - p[1]);
      H.beam(MT, C.black, [p[0], NH, p[1]], [q[0], NH, q[1]], 0.05, 0.05);
      for (let y = 1.6; y < NH; y += 1.0) H.beam(MT, '#2a2d31', [p[0], y, p[1]], [q[0], y, q[1]], 0.012, 0.012);
      const n = Math.round(L / 1.2);
      for (let k = 1; k < n; k++) { const s = k / n, x = p[0] + (q[0] - p[0]) * s, z = p[1] + (q[1] - p[1]) * s; H.beam(MT, '#2a2d31', [x, 1.4, z], [x, NH, z], 0.012, 0.012); }
    }
  }

  // ------------------------------------------------------------------ dugouts: low block roofs, open fronts, benches
  // third base (Illinois) along the west stands, first base (visitors) along the south stands; each has a navy fascia
  // with the name in orange and a padded rail across the opening
  const dugout = (x0, x1, z0, z1, face, name) => {
    const fr = H.rectFrames(x0, x1, z0, z1), [F, L] = fr[face], D = face === 'E' || face === 'W' ? x1 - x0 : z1 - z0;
    H.bx(TR, C.conc, x0, x1, 0, 0.12, z0, z1);
    for (const k of ['N', 'S', 'E', 'W']) if (k !== face) { const [G, LG] = fr[k]; H.fbx(TR, C.conc, G, 0, LG, 0, 2.3, 0, 0.25); }
    H.fq(TR, '#2b2f33', F, 0.3, L - 0.3, 0.12, 2.0, D - 0.26);                 // the back wall inside
    H.fbx(TR, C.navy, F, -0.1, L + 0.1, 2.0, 2.45, -0.15, D + 0.03);           // the roof slab and fascia (3 cm past the back wall's face)
    H.fbx(TR, '#5a5f63', F, -0.1, L + 0.1, 2.45, 2.5, -0.15, D + 0.03);
    H.fbx(MT, '#6f4a2c', F, 0.5, L - 0.5, 0.45, 0.5, D - 0.9, D - 0.3);       // the bench
    H.fbx(TR, C.navy, F, 0.4, L - 0.4, 0.95, 1.12, 0.1, 0.25);                 // the padded rail
    for (let u = 0.5; u < L; u += (L - 1) / Math.round((L - 1) / 2.5)) H.fbx(MT, C.black, F, u - 0.04, u + 0.04, 0.12, 2.0, 0.12, 0.2);
    Q.text(TR, C.orange, F, name, L / 2, 2.07, 0.3, -0.16, 0.02);
    kit.collideBox((x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0, 0, 2.5);
  };
  dugout(-254.6, -251.7, 1156.8, 1170.9, 'E', 'ILLINOIS');
  dugout(-229.4, -214.6, 1191.2, 1194.1, 'N', 'VISITORS');

  // ------------------------------------------------------------------ light towers (six, from their shadows)
  const tower = (x, z) => {
    const d = [toHome[0] + 45 - x, toHome[1] - 45 - z], L = Math.hypot(d[0], d[1]), nx = d[0] / L, nz = d[1] / L;
    H.cyl(MT, C.steel, 0.22, 0.4, 26, x, 0, z, 8); kit.collideCircle(x, z, 0.45, 26);
    const F = H.frame(x - nz * 2.6 + nx * 0.5, z + nx * 2.6 + nz * 0.5, nx, nz);
    H.fbx(MT, C.steel, F, 0, 5.2, 25.0, 25.15, 0, 0.35); H.fbx(MT, C.steel, F, 0, 5.2, 27.4, 27.55, 0, 0.35);
    for (const u of [0, 5.2]) H.fbx(MT, C.steel, F, u - 0.06, u + 0.06, 25.0, 29.9, 0, 0.3);
    H.fbx(MT, '#3a3f44', F, 0.1, 5.1, 25.1, 29.8, -0.1, 0.25);
    for (const y of [25.2, 26.4, 27.6, 28.8]) for (let u = 0.25; u < 5.0; u += 0.82) H.fq(MT, C.lamp, F, u, u + 0.68, y, y + 0.85, -0.12);
  };
  for (const [x, z] of [[-258.6, 1148], [-257.6, 1094], [-206, 1074.5], [-134.5, 1103], [-134.2, 1158], [-205, 1198.5]]) tower(x, z);

  // ------------------------------------------------------------------ the scoreboard beyond left-centre
  {
    const c = [-186.5, 1069.0], d = [toHome[0] - c[0], toHome[1] - c[1]], L = Math.hypot(d[0], d[1]), nx = d[0] / L, nz = d[1] / L;
    const BW = 13, F = H.frame(c[0] - nz * BW / 2, c[1] + nx * BW / 2, nx, nz);
    for (const u of [2.2, BW - 2.2]) { const p = F.P(u, 0, 0.4); H.bx(MT, C.steel, p[0] - 0.25, p[0] + 0.25, 0, 5.2, p[2] - 0.25, p[2] + 0.25); kit.collideCircle(p[0], p[2], 0.4, 5); }
    H.fbx(TR, C.board, F, 0, BW, 5.0, 12.4, 0, 0.8);
    H.fbx(TR, C.navy, F, -0.15, BW + 0.15, 12.4, 13.9, -0.05, 0.8);
    Q.text(TR, C.white, F, 'ILLINOIS FIELD', BW / 2, 12.75, 0.8, -0.08, 0.03);
    H.fq(MT, '#2c3440', F, 0.6, BW - 0.6, 8.6, 12.0, -0.02);                    // the video panel
    H.fq(TR, C.orange, F, 0.6, BW - 0.6, 8.45, 8.55, -0.03);
    // the line score: innings across, two rows
    for (let r = 0; r < 2; r++) for (let k = 0; k < 12; k++) H.fq(TR, k < 9 ? '#c9a640' : '#e2e2dc', F, 1.0 + k * 0.95, 1.7 + k * 0.95, 6.9 - r * 1.1, 7.6 - r * 1.1, -0.02);
    H.fq(TR, C.orange, F, 0.6, BW - 0.6, 5.25, 5.4, -0.02);
  }
  return D.mesh('illinois-field-ground');
}
