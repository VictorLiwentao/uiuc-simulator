// Football, basketball and tennis buildings south of the stadium, modelled from the satellite view, a Populous photo
// of Ubben at dusk and descriptions (no clear ground photos of Irwin, Smith or Atkins were available, so their walls
// are inferred and kept in the campus athletics language: red brick, pale metal, big glass):
//  - Irwin Indoor Practice Facility: a full-size indoor field under one long white standing-seam barrel vault spanning
//    east-west (the satellite shows the crown line and the transverse frames every ~11 m); a red-brick base with pale
//    ribbed metal walls above and a translucent clerestory under the eaves; arched end walls; a brick entrance block on
//    the north.
//  - Henry Dale and Betty Smith Football Center (2019, HNTB): three storeys of red brick with a limestone base and
//    band, a tall glass lobby at the east end toward Fourth Street, glass bands on the south, the name on the wall.
//  - Ubben Basketball Complex (1998, rebuilt 2021-23): low red-brick fronts with big windows in deep pale-grey frames,
//    a tall fully glazed entrance pavilion on the curved north front under a thin projecting white roof slab, the
//    taller practice gym behind with a metal-panel clerestory, a solar array on the south wing.
//  - Atkins Tennis Center (1991): a pre-engineered indoor court hall with a low-pitched charcoal metal roof, beige
//    ribbed metal walls over a brick wainscot, and a brick lobby and office block on the east side.
export const meta = { name: 'Irwin, Smith Center, Ubben and Atkins Tennis', osm: ['w137367398', 'w144480164', 'w138048568', 'r8728230'] };
import { makeHall } from './hall-kit.js';

export function build(kit) {
  const H = makeHall(kit);
  const { BR, TR, GL, MT, RF } = H;
  const THREE = H.THREE;
  const C = { brick: '#8a3b2a', lime: '#d3cbbb', panel: '#d9dbd8', panelD: '#bfc2c0', white: '#eeeeea', roofW: '#e2e3e0', conc: '#c3bdb2', glass: '#1d262b', glassT: '#24343f',
    orange: '#e84a27', navy: '#13294b', beige: '#cfc4ad', beigeD: '#b6ab94', charcoal: '#3d4144' };
  const fp = (id) => { const f = kit.footprint(id); return f ? f.outer : null; };

  // ribbed metal cladding on face F (u0..u1, y0..y1), ribs every 'st' metres
  function ribbed(F, u0, u1, y0, y1, c, cd, st = 1.2) {
    H.fq(MT, c, F, u0, u1, y0, y1, 0);
    for (let u = u0 + st / 2; u < u1; u += st) H.fq(MT, cd, F, u - 0.04, u + 0.04, y0, y1, -0.03);
  }

  // ================================================================ IRWIN INDOOR PRACTICE FACILITY
  {
    const X0 = -627.0, X1 = -560.6, Z0 = 687.6, Z1 = 794.8, EY = 10.5, CY = 23.5;
    const span = X1 - X0, R = (Math.pow(span / 2, 2) + Math.pow(CY - EY, 2)) / (2 * (CY - EY)), cyC = CY - R, xm = (X0 + X1) / 2;
    const yAt = (x) => cyC + Math.sqrt(Math.max(0, R * R - (x - xm) * (x - xm)));
    const NS = 28, xs = []; for (let i = 0; i <= NS; i++) xs.push(X0 - 0.6 + (span + 1.2) * i / NS);
    // the vault
    for (let i = 0; i < NS; i++) {
      const a = xs[i], b = xs[i + 1], ya = yAt(Math.min(Math.max(a, X0), X1)) - (a < X0 ? 0.3 : 0), yb = yAt(Math.min(Math.max(b, X0), X1)) - (b > X1 ? 0.3 : 0);
      H.quad(MT, C.roofW, [a, ya, Z0 - 0.6], [b, yb, Z0 - 0.6], [b, yb, Z1 + 0.6], [a, ya, Z1 + 0.6], [(a + b) / 2 - xm, R, 0]);
      H.quad(MT, '#cfd0cc', [a, ya - 0.25, Z0 - 0.6], [b, yb - 0.25, Z0 - 0.6], [b, yb, Z0 - 0.6], [a, ya, Z0 - 0.6], [0, 0, -1]);
      H.quad(MT, '#cfd0cc', [a, ya - 0.25, Z1 + 0.6], [b, yb - 0.25, Z1 + 0.6], [b, yb, Z1 + 0.6], [a, ya, Z1 + 0.6], [0, 0, 1]);
      for (const [z0, z1] of [[Z0 - 0.6, Z0 + 0.1], [Z1 - 0.1, Z1 + 0.6]]) H.quad(MT, '#cfd0cc', [a, ya - 0.25, z0], [b, yb - 0.25, z0], [b, yb - 0.25, z1], [a, ya - 0.25, z1], [0, -1, 0]);   // under the ends
    }
    for (const [x0, x1] of [[X0 - 0.6, X0 + 0.1], [X1 - 0.1, X1 + 0.6]]) H.quad(MT, '#cfd0cc', [x0, EY - 0.36, Z0 - 0.6], [x1, EY - 0.36, Z0 - 0.6], [x1, EY - 0.36, Z1 + 0.6], [x0, EY - 0.36, Z1 + 0.6], [0, -1, 0]);   // and under the eaves
    for (const [x, s] of [[X0 - 0.6, -1], [X1 + 0.6, 1]]) H.quad(MT, '#cfd0cc', [x, EY - 0.36, Z0 - 0.6], [x, EY - 0.36, Z1 + 0.6], [x, EY - 0.3, Z1 + 0.6], [x, EY - 0.3, Z0 - 0.6], [s, 0, 0]);
    // transverse frames (raised ribs) and seams
    for (let z = Z0 + 0.4; z < Z1; z += 10.7) for (let i = 0; i < NS; i++) { const a = xs[i], b = xs[i + 1]; H.beam(MT, '#c4c6c3', [a, yAt(Math.min(Math.max(a, X0), X1)) + 0.12, z], [b, yAt(Math.min(Math.max(b, X0), X1)) + 0.12, z], 0.35, 0.25); }
    for (let i = 1; i < NS; i += 2) H.beam(MT, '#d0d1cd', [xs[i], yAt(xs[i]) + 0.05, Z0 - 0.5], [xs[i], yAt(xs[i]) + 0.05, Z1 + 0.5], 0.06, 0.06);
    // long walls: brick base, clerestory, ribbed panels
    const RF4 = H.rectFrames(X0, X1, Z0, Z1);
    for (const k of ['E', 'W']) {
      const [F, L] = RF4[k];
      H.wall(BR, C.brick, F, 0, L, 0, 4.2, 0, []); H.slab(TR, C.lime, F, 0, L, 4.0, 4.35, -0.06, 0);
      ribbed(F, 0, L, 4.35, EY - 1.9, C.panel, C.panelD);
      H.fq(GL, '#8d9ea6', F, 0, L, EY - 1.9, EY - 0.3, 0.05); for (let u = 0; u <= L; u += 3.57) H.fbx(MT, C.panelD, F, u - 0.08, u + 0.08, EY - 1.9, EY - 0.3, -0.05, 0.05);
      H.fq(MT, C.panel, F, 0, L, EY - 0.3, EY + 0.1, 0);
      for (let u = 5.35; u < L; u += 10.7) H.slab(BR, C.brick, F, u - 0.45, u + 0.45, 0, 4.2, -0.35, 0);   // pilasters at the frames
      for (const u of [L * 0.25, L * 0.75]) { H.fbx(MT, '#5d6266', F, u - 1.8, u + 1.8, 0, 4.0, -0.05, 0.02); for (let y = 0.4; y < 4; y += 0.35) H.fq(MT, '#4f5357', F, u - 1.75, u + 1.75, y, y + 0.05, -0.06); }   // roll-up doors
    }
    // arched end walls: brick base, panels, a row of clerestory panels
    for (const k of ['N', 'S']) {
      const [F, L] = RF4[k];
      const pts = []; for (let i = 0; i <= 24; i++) { const u = L * i / 24, x = k === 'S' ? X0 + u : X1 - u; pts.push(new THREE.Vector2(u, yAt(x) - 0.05)); }
      const sh = new THREE.Shape([new THREE.Vector2(0, 4.35), new THREE.Vector2(L, 4.35), ...pts.reverse()]);
      const g = new THREE.ShapeGeometry(sh, 2); g.applyMatrix4(F.m); H.add(MT, g, C.panel);
      for (let u = 0.6; u < L; u += 1.2) { const x = k === 'S' ? X0 + u : X1 - u; H.fq(MT, C.panelD, F, u - 0.04, u + 0.04, 4.35, yAt(x) - 0.4, -0.03); }
      H.wall(BR, C.brick, F, 0, L, 0, 4.35, 0, []); H.slab(TR, C.lime, F, 0, L, 4.0, 4.35, -0.06, 0);
      for (let u = 4; u < L - 4; u += 2.4) H.fq(GL, '#8d9ea6', F, u, u + 2.0, 13.5, 15.0, -0.04);
    }
    // the north entrance block (bump in the outline) with the Illinois block I
    {
      const F = H.frame(-601.1, 683.5, 0, -1);
      const B = H.rectFrames(-601.1, -587.2, 683.5, 687.6);
      for (const k of ['N', 'E', 'W']) { const [Fb, L] = B[k]; H.wall(BR, C.brick, Fb, 0, L, 0, 7.5, 0, k === 'N' ? [{ u0: 4.2, u1: 9.7, y0: 0, y1: 3.2, D: 0.3, g: C.glassT }] : []); H.slab(TR, C.lime, Fb, -0.1, L + 0.1, 7.5, 7.85, -0.12, 0.3); }
      H.ext(RF, '#9a9c9b', H.rr(-601, -587.3, 683.6, 687.6), 7.2, 7.6);
      const [Fn] = B.N; H.sash(MT, '#2f3336', Fn, { u0: 4.2, u1: 9.7, y0: 0, y1: 3.2 }, 0.28, 0.08, [5.6, 8.3], [2.5]);
      H.door(Fn, 6.95, 0.2, { w: 2.6, h: 2.46, leaf: 2.36, flat: 0.4, pull: 'bar', frame: '#2f3336', glass: C.glassT });
      H.slab(MT, C.white, Fn, 3.4, 10.5, 3.4, 3.7, -2.2, 0);
      // a big orange block I
      const I = [[0, 0], [1.9, 0], [1.9, 0.55], [1.25, 0.55], [1.25, 1.85], [1.9, 1.85], [1.9, 2.4], [0, 2.4], [0, 1.85], [0.65, 1.85], [0.65, 0.55], [0, 0.55]];
      const sI = new THREE.Shape(I.map(([u, y]) => new THREE.Vector2(u + 6.0, y + 4.3)));
      const gI = new THREE.ExtrudeGeometry(sI, { depth: 0.12, bevelEnabled: false }); gI.translate(0, 0, 0.0); gI.applyMatrix4(Fn.m); H.add(MT, gI, C.orange);
      void F;
    }
  }

  // ================================================================ SMITH FOOTBALL CENTER
  {
    const ring = fp('w144480164');
    if (ring) {
      H.hall(ring, { floors: [0, 5.0, 9.4], top: 14.2, base: 1.0, gSill: 1.0, stoneTop: null, brick: C.brick, corniceBand: true, ww: 2.4, bay: 4.2, head: 0.6, pairEvery: 0,
        C: { stone: C.lime, frame: '#c9cdcf' }, cope: C.lime, roofCol: '#d9d9d5',
        glass: [[-546, -538, 788, 827, 0.2, 14.0], [-560, -540, 789, 795, 0.2, 14.0], [-620, -575, 858, 864, 5.0, 13.6], [-638, -628, 852, 864, 0.2, 13.6]],
        doors: [[-542.2, 853], [-600, 860.8]],
        rtus: [[-610, 820, 5, 3], [-590, 835, 4, 3], [-570, 815, 4, 3]], seed: 41 });
      // name on the north-east brick
      const F = H.frame(-542.2, 860.3, 1, 0);
      H.letters(MT, C.white, F, 'SMITH CENTER', 16.5, 10.2, 0.9, -0.05, 0.08);
      // a penthouse volume and roof terrace planters
      H.ext(BR, C.brick, H.rr(-610, -585, 815, 840), 14.2, 18.0); H.ext(TR, C.lime, kit.offset(H.rr(-610, -585, 815, 840), 0.12), 18.0, 18.4, [kit.offset(H.rr(-610, -585, 815, 840), -0.3)]); H.ext(RF, '#9a9c9b', H.rr(-609.8, -585.2, 815.2, 839.8), 17.8, 18.1);
      for (let x = -608; x < -587; x += 4.5) H.fq(GL, C.glassT, H.frame(x, 840, 0, 1), 0, 3, 15.2, 17.2, -0.01);
    }
  }

  // ================================================================ UBBEN BASKETBALL COMPLEX
  {
    const ring = fp('w138048568');
    if (ring) {
      H.hall(ring, { floors: [0], top: 7.6, base: 0.6, gSill: 0.6, brick: C.brick, ww: 3.4, bay: 5.6, surround: ['#c4c7c6', 0.3, 0.25], C: { stone: '#cfd0cc', frame: '#bfc3c4', sill: '#cfd0cc' }, cope: '#d4d5d1', roofCol: '#d9d9d5',
        glass: [[-364, -347, 1250, 1262, 0.1, 7.6], [-395, -386, 1328, 1348, 0.1, 7.0], [-320, -312, 1328, 1348, 0.1, 7.0]],
        doors: [[-355, 1345]], seed: 43 });
      // the glazed north pavilion rises above the wings, under a thin white roof slab
      const pav = [[-364, 1256.2], [-358.8, 1255.7], [-347, 1256.3], [-347, 1266], [-364, 1266]];
      for (const e of H.ringFrames(pav)) { H.fq(GL, C.glassT, e.F, 0, e.L, 7.6, 11.2, -0.05); for (let u = 0; u <= e.L + 0.01; u += e.L / Math.max(1, Math.round(e.L / 1.6))) H.fbx(MT, '#c9cdcf', e.F, u - 0.06, u + 0.06, 0.1, 11.2, -0.12, 0.02); H.fbx(MT, '#c9cdcf', e.F, 0, e.L, 3.9, 4.0, -0.12, 0.02); H.fbx(MT, '#c9cdcf', e.F, 0, e.L, 7.55, 7.65, -0.12, 0.02); }
      { const e = H.ringFrames(pav)[1]; H.door(e.F, e.L / 2, -0.38, { w: 3.0, h: 2.7, leaf: 2.3, flat: 0.4, pull: 'bar', frame: '#5d6266', glass: C.glassT }); }   // the way in
      H.ext(MT, C.white, kit.offset(pav, 2.4), 11.2, 11.75);
      H.ext(MT, '#d9dad6', kit.offset(pav, 2.45), 11.75, 11.85);
      H.ext(TR, C.brick, kit.offset(pav, -0.4), 7.6, 11.1);
      // the taller practice gym: brick with a metal-panel clerestory band, white roof with units
      const gym = H.rr(-386.5, -320.5, 1290.5, 1328.5), GF = H.rectFrames(-386.5, -320.5, 1290.5, 1328.5);
      for (const k of ['N', 'S', 'E', 'W']) { const [F, L] = GF[k]; H.wall(BR, C.brick, F, 0, L, 7.4, 12.0, 0, []); ribbed(F, 0, L, 12.0, 14.6, '#c9ccca', '#b0b3b1'); H.slab(MT, '#d4d5d1', F, -0.1, L + 0.1, 14.6, 14.9, -0.12, 0.3); }
      H.ext(RF, '#d9d9d5', kit.offset(gym, -0.1), 14.3, 14.7);
      H.rtu(-372, 1309, 5, 4, 14.7, 1.8); H.rtu(-333, 1309, 5, 4, 14.7, 1.8);
      // solar arrays on the south wing
      for (const x0 of [-381, -347]) for (let r = 0; r < 4; r++) { const z = 1333 + r * 2.4; H.sheet(GL, '#1e2a3c', [x0, 8.0, z], [x0 + 26, 8.0, z], [x0 + 26, 8.6, z + 1.6], [x0, 8.6, z + 1.6], [0, 1, -0.4]); }
      // the name over the glass
      const F = H.frame(-347, 1253.3, 0, -1);
      H.letters(MT, C.navy, F, 'UBBEN', 8.5, 11.27, 0.42, -0.03, 0.05);
    }
  }

  // ================================================================ ATKINS TENNIS CENTER
  {
    const main = [[-39.8, 1207.1], [-40.3, 1161.7], [-0.1, 1161.3], [1, 1270.8], [-38.1, 1271.2], [-38.5, 1226.8], [-46.4, 1226.8], [-46.6, 1207.2]];
    const EY = 8.0, RY = 11.4, XM = -20;
    for (const e of H.ringFrames(main)) {
      const { F, L } = e;
      H.wall(BR, '#8a4633', F, 0, L, 0, 2.4, 0, []); H.slab(TR, C.conc, F, 0, L, 2.4, 2.55, -0.05, 0);
      const isEnd = Math.abs(e.a[1] - e.b[1]) < 1;   // north and south ends carry the gable
      ribbed(F, 0, L, 2.55, EY, C.beige, C.beigeD, 1.0);
      if (isEnd && L > 30) {
        const P0 = F.P(0, 0), P1 = F.P(L, 0), uM = (XM - P0[0]) / (P1[0] - P0[0]) * L;
        H.tri(MT, C.beige, F.P(0, EY), F.P(L, EY), F.P(uM, RY), F.n);
      }
    }
    // low-pitched charcoal roof over the hall (ridge north-south), eave trim
    const X0 = -40.6, X1 = 1.3, Z0 = 1161, Z1 = 1271.6;
    H.sheet(RF, C.charcoal, [X0 - 0.4, EY - 0.1, Z0 - 0.4], [XM, RY, Z0 - 0.4], [XM, RY, Z1 + 0.4], [X0 - 0.4, EY - 0.1, Z1 + 0.4], [-1, 3, 0]);
    H.sheet(RF, C.charcoal, [XM, RY, Z0 - 0.4], [X1 + 0.4, EY - 0.1, Z0 - 0.4], [X1 + 0.4, EY - 0.1, Z1 + 0.4], [XM, RY, Z1 + 0.4], [1, 3, 0]);
    H.bx(MT, '#e6e6e2', X0 - 0.5, X0 - 0.3, EY - 0.4, EY, Z0 - 0.5, Z1 + 0.5); H.bx(MT, '#e6e6e2', X1 + 0.3, X1 + 0.5, EY - 0.4, EY, Z0 - 0.5, Z1 + 0.5);
    // the west bump's own low roof
    H.ext(RF, C.charcoal, H.rr(-46.58, -39.92, 1207.12, 1226.78), EY - 0.2, EY + 0.02);   // 2 cm inside the ribbed walls (their faces met)
    // the brick lobby and office blocks on the east side
    const lobby = [[0.5, 1219.4], [20.3, 1219.4], [20.2, 1245.7], [4.6, 1245.6], [4.7, 1227.7], [0.6, 1227.7]];
    const office = [[0.5, 1219.4], [0.4, 1206.4], [4.1, 1206.4], [4, 1198.8], [14.7, 1198.6], [15, 1219.2]];
    H.hall(lobby, { floors: [0], top: 6.2, base: 0.6, gSill: 0.6, brick: '#8a4633', ww: 2.6, bay: 4.0, C: { stone: C.lime, frame: '#c9cdcf' }, cope: C.lime, roofCol: '#7d7f80',
      glass: [[2, 21, 1243, 1248, 0.1, 5.4]], doors: [[20.25, 1232]], seed: 47 });
    H.hall(office, { floors: [0, 3.6], top: 7.4, base: 0.6, gSill: 0.9, brick: '#8a4633', ww: 1.6, bay: 3.2, C: { stone: C.lime, frame: '#c9cdcf' }, cope: C.lime, roofCol: '#7d7f80', seed: 53 });
    const F = H.frame(20.3, 1245.7, 1, 0);
    H.letters(MT, C.white, F, 'ATKINS TENNIS CENTER', 13.2, 5.42, 0.42, -0.02, 0.05);   // on the clear brick over the window heads
    H.fbx(MT, C.orange, F, 3.8, 22.6, 5.12, 5.22, -0.06, 0);
  }

  return { object: H.finish({ roofKind: 2 }) };
}
