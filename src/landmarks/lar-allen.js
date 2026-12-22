// Lincoln Avenue Residence (1947-49), Allen Hall (1956-58) and the Lincoln/Allen dining hall between them, on
// Lincoln Avenue and Gregory Drive, Urbana. Modelled from Commons photos of LAR and Allen and the satellite view:
//  - LAR: two four-storey Georgian red-brick wings (the north and south crosses of the OSM relation) with white
//    6-over-6 sash windows, grey hipped roofs with small gabled dormers and white box cornices, classical white door
//    surrounds; between them the one-storey lounge core with a long white-painted veranda on its Lincoln Avenue (east)
//    front: square posts pierced with stacked ovals, white railings with balusters, a scalloped valance, steps to the
//    drive.
//  - Allen Hall: four storeys of bright red brick in a dense grid of white windows, many with window air conditioners,
//    under low silver standing-seam hipped roofs with a brick chimney; two short wings embrace the west forecourt and
//    its central flat white entrance canopy on square brick posts; its east arm is part of the dining hall.
//  - The Lincoln/Allen dining hall: two storeys under flat roofs, red brick, floor-to-ceiling windows on the north and
//    south fronts, rooftop units.
export const meta = { name: 'Lincoln Avenue Residence and Allen Hall', osm: ['r19565297', 'w142439019', 'w1374193524', 'w1374193525', 'w142439012', 'w1374194691'] };
import { makeHall } from './hall-kit.js';

export function build(kit) {
  const H = makeHall(kit);
  const { BR, TR, GL, MT, RF } = H;
  const THREE = H.THREE;
  const C = { white: '#efeee9', whiteS: '#dedcd5', slate: '#5d6266', silver: '#b9bdbe', conc: '#c3bdb2', lime: '#d8d0bf' };

  // hipped roofs over rectangles sharing eave height and pitch (their slopes meet in valleys)
  const hips = (rects, y, pitch, col, M = RF, ov = 0.5, fasc = C.white) => rects.map(([x0, x1, z0, z1]) => H.hip(M, col, x0, x1, z0, z1, y, pitch * (Math.min(x1 - x0, z1 - z0) / 2 + ov), ov, fasc, C.whiteS));
  // a gabled dormer standing on a roof slope: front at (x,z) facing (nx,nz), sill at y
  function dormer(x, z, nx, nz, y, roofCol) {
    const G = H.frame(x + (nx === 0 ? -0.85 * nz : 0), z + (nz === 0 ? 0.85 * nx : 0), nx, nz);   // left end of a 1.7 m front
    H.fbx(MT, C.white, G, 0, 1.7, y, y + 1.65, 0, 2.6);
    const h = { u0: 0.35, u1: 1.35, y0: y + 0.25, y1: y + 1.45 };
    H.fq(GL, '#1d262b', G, h.u0, h.u1, h.y0, h.y1, -0.01);
    H.sash(MT, C.white, G, h, -0.02, 0.07, [0.85], [y + 0.85], 0.04);
    // gable roof
    const a = G.P(-0.15, y + 1.65, -0.2), b = G.P(1.85, y + 1.65, -0.2), m = G.P(0.85, y + 2.45, -0.2);
    const a2 = G.P(-0.15, y + 1.65, 2.6), b2 = G.P(1.85, y + 1.65, 2.6), m2 = G.P(0.85, y + 2.45, 2.6);
    H.quad(RF, roofCol, a, m, m2, a2, [-G.d[0], 1, -G.d[2]]); H.quad(RF, roofCol, m, b, b2, m2, [G.d[0], 1, G.d[2]]);
    H.tri(MT, C.white, G.P(0, y + 1.65, 0), G.P(1.7, y + 1.65, 0), G.P(0.85, y + 2.35, 0), G.n);
  }

  // ================================================================ LAR: the north and south wings (4 storeys)
  const LARfl = [0, 3.3, 6.45, 9.6], LARtop = 12.9;
  const larBrick = '#8a4433';
  const larOpts = { floors: LARfl, top: LARtop, base: 0.75, gSill: 0.95, stoneTop: null, brick: larBrick, bands: false, heads: false, muntins: true, ww: 1.05, sill: 0.95, head: 0.55,
    noRoof: true, noCope: true, doorStyle: 'classic', C: { stone: C.lime, sill: C.lime, frame: C.white } };
  const larN = [[621.5, 338.5], [609.9, 338.7], [609.5, 319.1], [594.4, 319.4], [594.1, 307.9], [613, 307.7], [612.7, 287.4], [624.5, 287.1], [624.8, 301.7], [643.1, 301.3], [643.3, 313.3], [621, 313.7]];
  const larS = [[620.8, 372.7], [621.3, 397.2], [643.9, 396.8], [644.1, 408.5], [625.7, 409], [626, 422.9], [614.2, 422.9], [613.7, 403.8], [595.4, 404.2], [595.1, 392], [610.2, 391.6], [609.8, 372.9]];
  H.hall(larN, { ...larOpts, doors: [[618.7, 287.2], [594.2, 313.6], [643.2, 307.5]], seed: 3 });
  H.hall(larS, { ...larOpts, doors: [[620.1, 422.9], [595.3, 402.2], [644, 402.6]], seed: 5 });
  // a white box cornice under the eaves
  for (const r of [larN, larS]) for (const e of H.ringFrames(r)) H.slab(MT, C.white, e.F, -0.05, e.L + 0.05, LARtop - 0.45, LARtop, -0.3, 0);
  const larRoofN = [[612.8, 624.6, 287.2, 313.5], [594.2, 613, 307.8, 319.3], [621, 643.2, 301.5, 313.5], [609.7, 621.5, 313.5, 338.6]];
  const larRoofS = [[610, 621, 372.8, 397], [595.2, 614, 392, 404.2], [614, 644, 397, 408.7], [614, 626, 404, 423]];
  hips(larRoofN.concat(larRoofS), LARtop, 0.58, C.slate);
  // dormers on the long slopes of the arms
  for (const [x0, x1, z0, z1] of larRoofN.concat(larRoofS)) {
    const W = x1 - x0, D = z1 - z0, yD = LARtop + 0.35;
    if (W > D) { for (let x = x0 + 4.5; x < x1 - 4; x += 6.5) { dormer(x, z1 - 0.9, 0, 1, yD, C.slate); dormer(x, z0 + 0.9, 0, -1, yD, C.slate); } }
    else { for (let z = z0 + 4.5; z < z1 - 4; z += 6.5) { dormer(x1 - 0.9, z, 1, 0, yD, C.slate); dormer(x0 + 0.9, z, -1, 0, yD, C.slate); } }
  }
  // chimneys
  for (const [x, z] of [[618.5, 300], [617.5, 404]]) { H.bx(BR, larBrick, x - 0.8, x + 0.8, LARtop, LARtop + 5.6, z - 0.6, z + 0.6); H.bx(TR, C.lime, x - 0.9, x + 0.9, LARtop + 5.6, LARtop + 5.8, z - 0.7, z + 0.7); }

  // ================================================================ LAR: the one-storey lounge core and its veranda
  {
    const core = [[609.9, 338.7], [621.5, 338.5], [621.5, 336.9], [625.5, 336.8], [626.3, 373.6], [620.8, 373.7], [620.8, 372.7], [609.8, 372.9], [609.7, 364.7], [590.3, 365], [590, 346.4], [610, 345.9]];
    H.hall(core, { floors: [0], top: 4.3, base: 0.6, gSill: 0.6, brick: larBrick, muntins: true, ww: 1.25, head: 0.15, noRoof: true, noCope: true, doorStyle: 'classic',
      doors: [[626.1, 355.2]], C: { stone: C.lime, sill: C.lime, frame: C.white }, seed: 9 });
    for (const e of H.ringFrames(core)) H.slab(MT, C.white, e.F, -0.05, e.L + 0.05, 3.9, 4.3, -0.25, 0);
    hips([[610, 626, 336.8, 373.6], [590.2, 610, 346.2, 365]], 4.3, 0.26, C.slate);
    // the veranda along the east front: x 626.3 .. 629.9, z 337.6 .. 372.9
    const VX0 = 626.3, VX1 = 629.9, VZ0 = 337.6, VZ1 = 372.9, VY = 3.35, F = H.frame(VX1, VZ1, 1, 0), L = VZ1 - VZ0;
    H.bx(TR, '#cfcac0', VX0, VX1 + 0.1, 0, 0.45, VZ0, VZ1);                 // porch deck on a low base
    H.bx(TR, '#b9b4aa', VX0, VX1 + 0.12, 0.45, 0.5, VZ0, VZ1);
    // the porch roof: a low hip leaning on the wall, white fascia, beaded ceiling
    H.quad(RF, C.slate, [VX0, VY + 1.2, VZ0 + 0.3], [VX0, VY + 1.2, VZ1 - 0.3], [VX1 + 0.35, VY + 0.3, VZ1 + 0.35], [VX1 + 0.35, VY + 0.3, VZ0 - 0.35], [1, 2, 0]);
    H.tri(RF, C.slate, [VX0, VY + 1.2, VZ0 + 0.3], [VX1 + 0.35, VY + 0.3, VZ0 - 0.35], [VX0, VY + 0.3, VZ0 - 0.35], [0, 1, -1]);
    H.tri(RF, C.slate, [VX0, VY + 1.2, VZ1 - 0.3], [VX0, VY + 0.3, VZ1 + 0.35], [VX1 + 0.35, VY + 0.3, VZ1 + 0.35], [0, 1, 1]);
    H.bx(MT, C.white, VX1 - 0.1, VX1 + 0.35, VY, VY + 0.32, VZ0 - 0.35, VZ1 + 0.35);
    H.bx(MT, C.white, VX0, VX1 + 0.35, VY, VY + 0.32, VZ0 - 0.35, VZ0 - 0.1); H.bx(MT, C.white, VX0, VX1 + 0.35, VY, VY + 0.32, VZ1 + 0.1, VZ1 + 0.35);
    H.hpave(MT, C.whiteS, VX0, VX1 + 0.3, VZ0 - 0.3, VZ1 + 0.3, VY - 0.001);
    H.quad(MT, C.whiteS, [VX0, VY - 0.001, VZ0 - 0.3], [VX1 + 0.3, VY - 0.001, VZ0 - 0.3], [VX1 + 0.3, VY - 0.001, VZ1 + 0.3], [VX0, VY - 0.001, VZ1 + 0.3], [0, -1, 0]);
    // posts: flat white piers pierced with two stacked ovals (the end posts are wider, as in the photos)
    const posts = []; const nb = 11; for (let i = 0; i <= nb; i++) posts.push(L * i / nb);
    const V2 = THREE.Vector2;
    for (const u of posts) {
      const w = (u === 0 || u === L) ? 0.9 : 0.55, a = Math.min(Math.max(u - w / 2, 0), L - w);
      const sh = new THREE.Shape([new V2(a, 0.5), new V2(a + w, 0.5), new V2(a + w, VY), new V2(a, VY)]);
      for (const [cy, ry] of [[1.35, 0.5], [2.45, 0.45]]) { const p = new THREE.Path(); p.absellipse(a + w / 2, cy, w * 0.28, ry, 0, Math.PI * 2, true); sh.holes.push(p); }
      for (const [dep, flip] of [[-0.06, false], [0.06, true]]) {
        const g = new THREE.ShapeGeometry(sh, 10); if (flip) { g.scale(1, 1, -1); }
        g.translate(0, 0, -(dep + 0.35)); g.applyMatrix4(F.m); if (flip) { const ix = g.index.array; for (let i = 0; i < ix.length; i += 3) { const t = ix[i]; ix[i] = ix[i + 1]; ix[i + 1] = t; } }
        H.add(MT, g, C.white);
      }
      H.fbx(MT, C.white, F, a, a + w, 0.5, 0.75, 0.25, 0.47);
      H.sq(MT, C.white, F, a, 0.5, VY, 0.29, 0.41, -1); H.sq(MT, C.white, F, a + w, 0.5, VY, 0.29, 0.41, 1);
      const p = F.P(a + w / 2, 0, 0.35); kit.collideBox(p[0], p[2], 0.14, w, 0, VY);
    }
    // railings with balusters between the posts (open where the steps come up)
    const stepU = L * 0.5;
    for (let i = 0; i < nb; i++) {
      const a = posts[i] + 0.3, b = posts[i + 1] - 0.3;
      if (Math.abs((a + b) / 2 - stepU) < 2) continue;
      H.fbx(MT, C.white, F, a, b, 1.42, 1.5, 0.27, 0.43); H.fbx(MT, C.white, F, a, b, 0.6, 0.66, 0.3, 0.4);
      for (let u = a + 0.1; u < b; u += 0.14) H.fbx(MT, C.white, F, u - 0.02, u + 0.02, 0.66, 1.42, 0.33, 0.37);
      const pa = F.P(a, 0, 0.35), pb = F.P(b, 0, 0.35); kit.collideBox((pa[0] + pb[0]) / 2, (pa[2] + pb[2]) / 2, 0.12, Math.abs(pb[2] - pa[2]), 0, 1.5);
    }
    // the scalloped valance under the beam, bay by bay
    for (let i = 0; i < nb; i++) {
      const a = posts[i] + 0.28, b = posts[i + 1] - 0.28, n = Math.max(3, Math.round((b - a) / 0.42)), s = (b - a) / n;
      const sh = new THREE.Shape(); sh.moveTo(a, VY); sh.lineTo(b, VY); sh.lineTo(b, VY - 0.2);
      for (let k = n - 1; k >= 0; k--) sh.absarc(a + s * (k + 0.5), VY - 0.2, s / 2, 0, -Math.PI, true);
      sh.lineTo(a, VY);
      for (const flip of [false, true]) {
        const g = new THREE.ShapeGeometry(sh, 4); if (flip) g.scale(1, 1, -1);
        g.translate(0, 0, -(flip ? 0.33 : 0.31)); g.applyMatrix4(F.m);
        if (flip) { const ix = g.index.array; for (let j = 0; j < ix.length; j += 3) { const t = ix[j]; ix[j] = ix[j + 1]; ix[j + 1] = t; } }
        H.add(MT, g, C.white);
      }
    }
    // steps down to the drive, hanging lanterns, shrubs along the deck
    for (let k = 0; k < 3; k++) H.fbx(TR, C.conc, F, stepU - 1.3, stepU + 1.3, 0, 0.45 - k * 0.15, -0.35 * (k + 1), -0.35 * k + 0.01);
    for (const u of [L * 0.25, L * 0.75]) { H.fbx(MT, '#2a2a28', F, u - 0.12, u + 0.12, VY - 0.85, VY - 0.45, 1.6, 1.84); H.fq(GL, '#3a3420', F, u - 0.1, u + 0.1, VY - 0.8, VY - 0.5, 1.59); kit.lamp(...F.P(u, VY - 0.65, 1.56), 0.26, 20); }
    for (let u = 1.2; u < L - 1; u += 1.6) if (Math.abs(u - stepU) > 2.6) kit.shrub(VX1 + 0.9, 0, VZ1 - u, 0.9, 1.3, [0.85, 0.95, 0.8]);
  }

  // ================================================================ ALLEN HALL (4 storeys) and its dining link
  {
    const allen = [[544.3, 364.4], [544.6, 391.9], [547.9, 391.9], [547.9, 398.5], [564.4, 398.4], [564.6, 410], [533.1, 410.3], [533, 396.7], [519.2, 396.8], [519.1, 385], [532.5, 384.8], [531.9, 328.1], [518.4, 328.2], [518.3, 316.4], [532, 316.3], [531.8, 302.8], [563.4, 302.5], [563.5, 314.3], [546.5, 314.5], [546.6, 321.2], [543.9, 321.2], [544.2, 347.5]];
    const AB = '#8e3b2a', AT = 12.4;
    H.hall(allen, { floors: [0, 3.2, 6.25, 9.3], top: AT, base: 0.7, gSill: 0.95, brick: AB, ww: 1.1, bay: 2.65, sill: 0.9, head: 0.5, ac: 0.55, noRoof: true, noCope: true,
      doors: [[531.9, 356.5], [563.5, 308.4], [564.5, 404.2]], C: { stone: '#cfc8bb', sill: '#cfc8bb', frame: C.white }, seed: 11 });
    for (const e of H.ringFrames(allen)) H.slab(MT, C.white, e.F, -0.05, e.L + 0.05, AT - 0.35, AT, -0.12, 0);
    hips([[531.9, 544.4, 302.6, 410.2], [544.4, 563.5, 302.6, 314.4], [544.4, 564.5, 398.4, 410.2], [518.3, 531.9, 316.3, 328.2], [519.1, 531.9, 384.9, 396.8], [544.3, 548, 391.9, 398.5]], AT, 0.3, C.silver, MT, 0.55, C.white);
    // standing seams on the long spine slopes
    for (let z = 309.6; z < 403.3; z += 0.9) for (const s of [-1, 1]) { const xe = s < 0 ? 531.35 : 544.95, xr = 538.15; H.beam(MT, '#a6aaab', [xe, AT + 0.02, z], [xr + s * 0.1, AT + 0.3 * 6.8 + 0.02, z], 0.03, 0.03); }
    // the chimney
    H.bx(BR, AB, 536.8, 539.4, AT, AT + 4.6, 332, 334.2); H.bx(TR, '#cfc8bb', 536.6, 539.6, AT + 4.6, AT + 4.85, 331.8, 334.4);
    // the forecourt canopy on square brick posts
    const cx0 = 522.2, cx1 = 531.9, cz0 = 350.2, cz1 = 362.8, cy = 3.55;
    H.bx(MT, C.white, cx0, cx1, cy, cy + 0.42, cz0, cz1); H.bx(MT, C.whiteS, cx0 + 0.1, cx1, cy - 0.02, cy, cz0 + 0.1, cz1 - 0.1);
    for (const [x, z] of [[cx0 + 0.6, cz0 + 0.6], [cx0 + 0.6, cz1 - 0.6], [cx0 + 0.6, (cz0 + cz1) / 2 - 2.1], [cx0 + 0.6, (cz0 + cz1) / 2 + 2.1]]) {
      H.bx(BR, AB, x - 0.4, x + 0.4, 0, cy, z - 0.4, z + 0.4); H.bx(TR, '#cfc8bb', x - 0.45, x + 0.45, 0, 0.3, z - 0.45, z + 0.45); kit.collideBox(x, z, 0.8, 0.8, 0, cy);
    }
    H.bx(TR, C.conc, cx0 - 1, cx1, -0.1, 0.08, cz0 - 1, cz1 + 1);
  }

  // ================================================================ LINCOLN/ALLEN DINING HALL (2 storeys, flat roofs)
  {
    const din = [[544.1, 337.2], [552.8, 337], [552.8, 333.6], [569.7, 333.5], [569.7, 326], [578, 325.8], [577.9, 311.4], [594.2, 311.3], [594.4, 319.4], [609.5, 319.1], [609.6, 326.4], [598.1, 326.6], [598.4, 346.3], [590, 346.4], [590.7, 392], [595.1, 392], [595.2, 398.4], [578.9, 398.6], [578.8, 398], [575.4, 398], [575.5, 409.2], [564.6, 409.3], [564.5, 395.8], [578.5, 391.1], [578.3, 378.1], [552.9, 378.4], [552.8, 374.9], [544.4, 375]];
    H.hall(din, { floors: [0, 4.6], top: 9.2, base: 0.6, gSill: 0.6, brick: '#8a3e2d', ww: 1.7, head: 0.45, C: { stone: '#cfc8bb', frame: C.white }, cope: '#d9d6cf', roofCol: '#7d7f81', seed: 17,
      glass: [[576, 596, 308, 314, 0.3, 8.4], [578, 596, 395, 401, 0.3, 8.4], [563, 577, 405, 412, 0.3, 8.4]],
      doors: [[590.5, 380], [565, 378.25], [603.8, 326.5]],
      rtus: [[585, 330, 4, 3], [585, 360, 5, 3], [560, 370, 3, 3], [600, 322, 3, 2.5], [570, 385, 3, 2.5]] });
  }

  return { object: H.finish({ roofKind: 6 }) };
}
