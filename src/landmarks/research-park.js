// Research Park at the University of Illinois (round 12): the park south of St. Mary's Road between South Neil Street
// and South First Street, down to Windsor Road, with its streets, lots, ponds and plazas. research-park-parts.js holds
// the shared toolkit and the rest of the area (the South Neil Street strip, Ashton Woods Apartments, the Fire Service
// Institute grounds, the art studios' neighbours, garages and silos).
// References (nothing ships), scratchpad r12/rp/refs/NOTES.md: Street View May 2026 of the Research Park monument at
// First and St. Mary's (brick wall, gabled pier with the orange block I, ILLINOIS RESEARCH PARK on limestone, a flower
// bed), the Caterpillar Building on First (two storeys of red brick, brick piers between triple windows, white coping),
// the Atkins Building, EnterpriseWorks on Hazelwood (grey metal panels with buff pilaster strips, a tan block stair
// tower, the brick-and-glass wing and its patio umbrellas), the Z-2 / State Farm building (three storeys of red brick, a
// limestone band), the Water Survey on Griffith (red brick, limestone bands, overhead doors); satellite imagery for
// the lots, islands, ponds and the labels of the INHS labs, studios and storage sheds.
// The walks, street lamps, MTD stops and shelters, bike racks the map marks, power lines and the map's trees are global
// systems; checked against them this file adds:
//  - the Research Park buildings fitted to their outlines (about forty: Atkins, Forbes Natural History, Caterpillar,
//    EnterpriseWorks, Evers, Z-2, Z3, Ameren, the regional office, the Oak Street buildings, the Administrative
//    Information Center, the Children's Research Center, the Water Survey campus and the LIFE Home, the INHS labs and
//    sheds, the south studios and storage), with office entries, canopies and aprons at the map's doors;
//  - the brick monument signs at First and St. Mary's and at First and Hazelwood, stone name monuments at the main
//    buildings, Research Park wayfinding posts;
//  - the pond: a riprap edge, the aerating fountain, prairie plantings and benches on the walk; the drainage swale;
//  - surface lots striped along the map's aisles, wheel stops, island trees and light poles, accessible stalls and
//    parked cars; office plazas with benches, bins, planters and bike racks; EnterpriseWorks' patio.
// Meshes: one set of toolkit buckets per file (brick, trim, glass, metal, roof, decals, props, signs, two car bodies):
// 10 draw calls here, 10 in the parts file.
import { makeRP, buildParts, inBox, obb, pip, ringD, areaOf } from './research-park-parts.js';

const PARK = {
  atkins: 'w138260156', forbes: 'w138260147', cat: 'w138260144', ew: 'w138260154', evers: 'w526845930', z2: 'w138383869', z3: 'w138383881',
  ameren: 'w138383862', regional: 'w138383863', oak2001: 'w569801140', oak2109: 'w1486263951', oak2111: 'w1486263952', aic: 'w138383872',
  crc: 'r8128904', life: 'w1375108976', b1: 'w1375108980', b2: 'r18948947', b3: 'w1375108981', b4: 'w545306666', b5: 'w545306667',
  b6: 'w545306668', b7: 'w569512644', b8: 'w569512645', b9: 'w569512650', b11: 'w545306669', annex: 'r8116765', biocon: 'w563119001',
  brl: 'w563118993', core: 'w563119022', lab1: 'w1412398532', lab2: 'w1553406481', lab3: 'w1553406480', brc: 'w563118962',
  chester: 'w1553404885', fsibig: 'w1094958177',
};
const SHEDS = ['w563118999', 'w563119010', 'w563119012', 'w563119014', 'w563119016', 'w563119018', 'w563119020', 'w563118995', 'w1553406479', 'w563118958', 'w1553404873', 'w1553404882', 'w1553404883'];
const STUDIOS = ['w1553404874', 'w1553404875', 'w1553404876', 'w1553404877', 'w1553404878', 'w1553404879', 'w1553404880', 'w1553404881', 'w1553404884'];
// the parts file's buildings (claimed here: meta.osm is this module's)
const PARTS = ['w506141511', 'w617099229', 'w617099232', 'w617099230', 'w1532365156', 'w1532365157', 'w1532365158', 'w1094958170', 'w611843877', 'w1094958169',
  'w1094958171', 'w1094958164', 'w1094958168', 'w617099606', 'w611843879', 'w102923849', 'w1094957496', 'w617097409', 'w1094957497', 'w617099607', 'w1094958165',
  'w566506938', 'w617097404', 'w617097405', 'w566506934', 'w1094958166', 'w1094958167', 'w1532353093', 'w1094958172', 'w1094958173', 'w1449948103', 'w1449948105',
  'w234138333', 'w234138334', 'w234138335', 'w234138337', 'w234138338', 'w234138339', 'w234138340', 'w234138341', 'w234138342', 'w234138343', 'w234138344',
  'w234138345', 'w234138346', 'w234138336', 'w234138353', 'w234138351', 'w138383888', 'w138383851', 'w138383852', 'w1553406482', 'w1553406488', 'w1553406489',
  'w1094958175', 'w1094958174', 'w138383889', 'w138383882', 'w1094958176', 'w1553406483', 'w1553406485', 'w1553406486', 'w1553406487', 'w1553406484',
  'w138383870', 'w138383846'];
// plus the I Hotel and Illinois Conference Center east of First Street (handed over in round 12; built in the parts file)
export const meta = { name: 'Research Park', osm: [...Object.values(PARK), ...SHEDS, ...STUDIOS, ...PARTS, 'w138383849'], detail: false };

export function* build(kit) {
  const { THREE } = kit;
  const R = yield* makeRP(kit, 'rp1', { seed: 2027, veg: 240, cars: 115, carSeed: 31 });
  const { H, C } = R;
  const built = new Map();
  const TAU = Math.PI * 2;
  yield;

  // the side of a footprint that faces its lot or street: an office entry zone in the middle of that wall
  function autoEntry(id, o = {}) {
    const f = kit.footprint(id); if (!f) return [];
    const ring = f.outer;
    let tx = null, tz = null, bd = o.reach ?? 90;
    for (const a of R.AREAS) { if (a.cls !== 'parking' || a.A < 300) continue; let cx = 0, cz = 0; for (const [x, z] of a.r) { cx += x; cz += z; } cx /= a.r.length; cz /= a.r.length; const d = Math.hypot(cx - f.cx, cz - f.cz); if (d < bd) { bd = d; tx = cx; tz = cz; } }
    if (o.toward) [tx, tz] = o.toward;
    if (tx === null) { const nr = R.nearestRoad(f.cx, f.cz, q => q.cls <= 1, 200); if (nr) { tx = nr.px; tz = nr.pz; } else return []; }
    let best = null;
    for (const e of H.ringFrames(ring)) {
      if (e.L < (o.minL ?? 9)) continue;
      const m = e.F.P(e.L / 2, 0), dx = tx - m[0], dz = tz - m[2], dl = Math.hypot(dx, dz) || 1;
      const sc = (dx * e.F.n[0] + dz * e.F.n[2]) / dl * Math.sqrt(e.L);
      if (!best || sc > best.sc) best = { sc, e };
    }
    if (!best) return [];
    const { F, L } = best.e, u = o.u != null ? L * o.u : L / 2, p = F.P(u, 0);
    return [{ x: p[0], z: p[2], w: o.w ?? 5.2, kind: 'office', canopy: o.canopy, canopyC: o.canopyC, glass: o.glass, nx: F.n[0], nz: F.n[2] }];
  }
  const B = (key, id, st) => { try { const b = R.building(id, st); if (b) { built.set(key, { ...b, id, st }); } return b; } catch (e) { R.log.push('bld ' + id + ' ' + e.message); return null; } };

  // ---------------------------------------------------------------- styles
  const brickOffice = (c, o = {}) => ({ mat: 'BR', c, n: 2, gf: 4.3, fh: 4.0, bay: 3.8, wr: 0.64, sill: 0.85, gSill: 0.75, head: 0.85, band: ['#d8d0bd', 0.28], bandG: true, plinth: ['#5f5b56', 0.55], cope: '#ecebe7', parapet: 1.0, glass: '#273741', frame: '#c4c8c9', mull: 1.25, doorKind: 'office', signName: false, ...o });

  // ---------------------------------------------------------------- the park along First Street and Oak Street
  B('atkins', PARK.atkins, brickOffice('#8b4633', { bay: 3.4, wr: 0.56, mull: 0.95 }));
  yield;
  B('forbes', PARK.forbes, brickOffice('#9a6a4c', { n: 3, fh: 3.9, bay: 3.6, band: ['#e0d6c0', 0.3], cope: '#d9d4c8', copeM: 'TR', pil: ['#c9b892', 0.8, 3],
    entries: autoEntry(PARK.forbes, { w: 7, canopy: 3.2, canopyC: '#d2d6d8' }) }));
  yield;
  B('cat', PARK.cat, brickOffice('#84402f', { bay: 4.6, wr: 0.72, mull: 1.2, band: null, plinth: ['#6a3b2e', 0.45], cope: '#f1f1ee', parapet: 1.25, head: 0.95,
    entries: autoEntry(PARK.cat, { w: 6 }) }));
  yield;
  {
    const b = B('ew', PARK.ew, { mat: 'MT', c: '#c7c9c7', n: 2, gf: 4.3, fh: 4.0, bay: 3.4, wr: 0.48, sill: 1.0, gSill: 0.9, head: 1.0, D: 0.12, glass: '#2a3a45', frame: '#bfc3c4', mull: 1.3,
      pil: ['#d8c79e', 0.75, 1], plinth: ['#a39b8a', 0.4], cope: '#d0d2d0', parapet: 0.9, doorKind: 'office', signName: false, entries: autoEntry(PARK.ew, { w: 6.5, canopy: 0 }) });
    if (b) {
      // the tan split-face block stair tower at the corner nearest Hazelwood, with a tall slot window
      const ob = obb(b.ring); let bestC = null;
      for (const [u, v] of [[ob.u0, ob.v0], [ob.u1, ob.v0], [ob.u1, ob.v1], [ob.u0, ob.v1]]) { const [x, z] = ob.W(u, v); if (!bestC || z > bestC.z) bestC = { x, z, u, v }; }
      const su = bestC.u === ob.u0 ? 1 : -1, sv = bestC.v === ob.v0 ? 1 : -1;
      const [tx, tz] = ob.W(bestC.u + su * 2.6, bestC.v + sv * 2.6);
      H.add(H.TR, kit.box(5.4, b.top + 3.0, 5.4, tx, 0, tz, -ob.ang), '#c9ad84');
      H.add(H.MT, kit.box(5.6, 0.3, 5.6, tx, b.top + 3.0, tz, -ob.ang), '#d0d2d0');
      const [wx, wz] = ob.W(bestC.u - su * 0.06 + su * 2.6, bestC.v + sv * 2.6 - sv * 2.75);
      H.add(H.GL, kit.box(1.0, b.top + 0.6, 0.12, ...[wx, 1.2, wz], -ob.ang), '#2e4250');
    }
  }
  yield;
  B('evers', PARK.evers, brickOffice('#b08e6a', { n: 2, bay: 3.2, wr: 0.5, band: ['#8f6f52', 0.25], plinth: ['#7a6450', 0.6], cope: '#d8d2c4', entries: autoEntry(PARK.evers) }));
  yield;
  B('z2', PARK.z2, brickOffice('#8e4532', { n: 3, fh: 3.9, bay: 3.2, wr: 0.6, mull: 0.9, band: ['#dcd3bf', 0.35], cope: '#ecebe7', entries: autoEntry(PARK.z2, { w: 6, canopy: 2.8, canopyC: '#3a3e42' }) }));
  yield;
  B('z3', PARK.z3, { mat: 'TR', c: '#cdbf9f', n: 2, gf: 4.3, fh: 4.0, ribbon: true, pier: 0.09, pierC: '#8e989d', bay: 1.6, sill: 1.1, gSill: 0.9, head: 1.0, glass: '#2c4655', plinth: ['#8f8068', 0.5], cope: '#b8a988', copeM: 'TR', parapet: 1.1, doorKind: 'office', entries: [{ x: -1020.4, z: 2042.6, w: 6.5, kind: 'office', nx: 0.969, nz: 0.246 }] });
  yield;
  B('ameren', PARK.ameren, { mat: 'BR', c: '#6c3a2d', n: 2, gf: 4.4, fh: 4.0, ribbon: true, pier: 0.1, pierC: '#5a5f63', bay: 1.7, sill: 0.95, gSill: 0.5, head: 0.95, glass: '#2f4a58', plinth: ['#4a4c4e', 0.4], cope: '#5a5f63', parapet: 1.0, pil: ['#8f969a', 0.5, 5], doorKind: 'office', entries: autoEntry(PARK.ameren, { w: 7, canopyC: '#5a5f63' }) });
  yield;
  B('regional', PARK.regional, { mat: 'BR', c: '#7a4f3e', n: 3, gf: 4.2, fh: 3.8, ribbon: true, pier: 0.12, pierC: '#6a4436', bay: 1.5, sill: 1.0, gSill: 0.9, head: 1.1, glass: '#25333c', band: ['#c8bca4', 0.25], plinth: ['#c8bca4', 0.5], cope: '#c8bca4', copeM: 'TR', parapet: 1.0, doorKind: 'office', entries: autoEntry(PARK.regional, { w: 7, canopy: 3.0, canopyC: '#c8bca4', toward: [-1034.9, 2240], u: 0.334 }) });
  yield;
  B('oak2001', PARK.oak2001, { mat: 'TR', c: '#e3e1db', n: 2, gf: 4.4, fh: 4.0, bay: 3.0, wr: 0.78, sill: 0.7, gSill: 0.2, head: 0.9, glass: '#2b4352', frame: '#9ea4a6', mull: 1.0, plinth: ['#55595c', 0.3], cornerPier: ['#54595d', 'MT'], cope: '#54595d', parapet: 1.0, doorKind: 'office', entries: autoEntry(PARK.oak2001, { w: 7, canopyC: '#54595d' }) });
  yield;
  for (const [k, id, c] of [['oak2109', PARK.oak2109, '#3e4347'], ['oak2111', PARK.oak2111, '#6b7074']])
    B(k, id, { mat: 'MT', c, n: 2, gf: 4.6, fh: 4.2, bay: 2.4, wr: 0.7, sill: 0.6, gSill: 0.1, head: 0.8, D: 0.15, glass: '#2d4756', frame: '#2a2e31', mull: 0, transom: 0.72, plinth: ['#2a2d30', 0.3], cope: '#2a2d30', parapet: 1.2, doorKind: 'office', entries: autoEntry(id, { w: 7.5, canopy: 3.4, canopyC: '#2a2d30' }) });
  yield;

  // ---------------------------------------------------------------- the Gerty Drive / Kirk Drive / Bailey Drive campus
  B('aic', PARK.aic, { mat: 'BR', c: '#874a37', n: 3, gf: 4.0, fh: 3.7, ribbon: true, pier: 0.12, pierC: '#7a4232', bay: 1.6, sill: 1.0, gSill: 0.9, head: 1.0, glass: '#22313a', band: ['#d4c9b2', 0.3], plinth: ['#d4c9b2', 0.5], cope: '#ecebe7', parapet: 1.0, doorKind: 'office', entries: autoEntry(PARK.aic, { w: 6 }) });
  yield;
  B('crc', PARK.crc, brickOffice('#94523d', { n: 2, bay: 3.0, wr: 0.55, band: ['#d6cdb6', 0.3], cope: '#d6cdb6', copeM: 'TR', entries: autoEntry(PARK.crc, { w: 6, canopyC: '#2f5e8a' }) }));
  yield;
  const water = (c) => ({ mat: 'BR', c, n: 1, gf: 4.8, top: 5.4, bay: 3.4, wr: 0.5, gSill: 1.0, head: 1.0, band: ['#d8cfba', 0.3], bandG: true, plinth: ['#d8cfba', 0.55], cope: '#d8cfba', copeM: 'TR', parapet: 0.8, glass: '#24323b', doorKind: 'office', signName: false, sf: { canopy: 1.6 } });
  B('b1', PARK.b1, { ...water('#8d4a37'), n: 2, gf: 4.3, fh: 4.0, top: undefined });
  yield;
  B('b2', PARK.b2, { ...water('#8a4735'), entries: autoEntry(PARK.b2, { w: 5 }) });
  yield;
  B('b3', PARK.b3, water('#91503b'));
  yield;
  B('b4', PARK.b4, water('#8b4c38'));
  yield;
  B('b5', PARK.b5, water('#8e4e3a'));
  yield;
  B('b6', PARK.b6, water('#874633'));
  yield;
  B('b7', PARK.b7, { ...water('#93533d'), gf: 4.0, top: 4.4 });
  yield;
  B('b8', PARK.b8, water('#8a4936'));
  yield;
  B('b9', PARK.b9, water('#8f4f3a'));
  yield;
  B('b11', PARK.b11, { ...water('#8a4735'), n: 2, gf: 4.3, fh: 4.0, top: undefined });
  yield;
  // the LIFE Home: a research house that is built as a house (ranch, siding, gable, a porch at the door)
  B('life', PARK.life, { mat: 'TR', c: '#d9d3c4', n: 1, gf: 3.0, top: 3.0, bay: 3.4, wr: 0.42, gSill: 0.9, head: 0.6, glass: '#2a3a44', frame: '#f2f1ec', mull: 0.6, roof: 'gable', roofC: '#4e5357', pitch: 0.45, ov: 0.5, gableC: '#d9d3c4', gableM: 'TR', plinth: ['#8f8577', 0.4], doorKind: 'office', signName: false, sf: { canopy: 2.2, canopyC: '#f2f1ec', w: 3 } });
  yield;

  // ---------------------------------------------------------------- INHS labs, Building Research Council, sheds
  B('annex', PARK.annex, brickOffice('#9b5f45', { n: 1, gf: 4.6, top: 5.2, bay: 3.2, wr: 0.5, band: null, cope: '#d8d2c4', copeM: 'TR', entries: autoEntry(PARK.annex, { w: 4.5, canopy: 1.8 }) }));
  yield;
  B('biocon', PARK.biocon, brickOffice('#a07150', { n: 1, gf: 4.6, top: 5.2, bay: 3.4, wr: 0.45, band: ['#7d5a42', 0.25], cope: '#d8d2c4', entries: autoEntry(PARK.biocon, { w: 4.5, canopy: 1.8 }) }));
  yield;
  B('brl', PARK.brl, { mat: 'MT', c: '#d8d6cf', n: 1, gf: 5.4, top: 5.6, bay: 4.0, wr: 0.35, gSill: 2.6, head: 0.8, glass: '#33434c', frame: '#50565a', plinth: ['#8b8982', 0.9], pil: ['#b3b2aa', 0.22, 1], roof: 'lowgable', roofC: '#7b8186', entries: autoEntry(PARK.brl, { w: 4, canopy: 0 }) });
  yield;
  B('core', PARK.core, { mat: 'MT', c: '#cfcbc1', n: 1, gf: 5.6, top: 5.8, blank: true, plinth: ['#8b8982', 0.9], pil: ['#adaba3', 0.22, 1], roof: 'lowgable', roofC: '#8a8f93', entries: [] });
  yield;
  B('lab1', PARK.lab1, brickOffice('#a26a4d', { n: 1, gf: 4.4, top: 4.8, bay: 3.0, wr: 0.5, band: null, entries: autoEntry(PARK.lab1, { w: 4, canopy: 1.6 }) }));
  yield;
  B('lab2', PARK.lab2, { mat: 'MT', c: '#c4c8c6', n: 1, gf: 5.0, top: 5.2, bay: 3.6, wr: 0.4, gSill: 1.6, head: 0.8, frame: '#50565a', plinth: ['#85837d', 0.9], pil: ['#a3a8a6', 0.22, 1], roof: 'lowgable', roofC: '#4f6f8a', entries: autoEntry(PARK.lab2, { w: 4, canopy: 0 }) });
  yield;
  B('lab3', PARK.lab3, brickOffice('#8f5b44', { n: 1, gf: 4.4, top: 4.8, bay: 3.0, wr: 0.5, band: null, entries: autoEntry(PARK.lab3, { w: 4, canopy: 1.6 }) }));
  yield;
  B('brc', PARK.brc, brickOffice('#b39071', { n: 2, gf: 4.0, fh: 3.6, bay: 3.2, wr: 0.5, band: ['#8a6a50', 0.25], plinth: ['#7a6450', 0.6], cope: '#d8d2c4', entries: autoEntry(PARK.brc, { w: 5 }) }));
  yield;
  // white metal storage sheds and greenhouse service buildings (low gables, an overhead door each)
  for (const id of SHEDS) {
    const doors = autoEntry(id, { w: 3.6, minL: 6 }).map(d => ({ ...d, kind: 'garage', dh: 3.4 }));
    B('shed:' + id, id, { mat: 'MT', c: R.pick(['#e6e6e1', '#dcdcd6', '#e9e7e0']), n: 1, gf: 4.2, top: 4.4, bay: 4, wr: 0.3, gSill: 2.0, head: 0.8, glass: '#3a4a52', frame: '#5b6166', plinth: ['#8b8982', 0.9], pil: ['#b9bbb6', 0.22, 1], roof: 'lowgable', roofC: R.pick(['#9da3a6', '#8c9296', '#a9aeb0']), entries: doors });
    yield;
  }
  // the School of Art and Design south studios and storage: pre-engineered metal buildings, clerestory bands
  for (const [k, id] of STUDIOS.entries()) {
    const doors = autoEntry(id, { w: 4.2, minL: 8 }).map(d => ({ ...d, kind: k % 3 === 0 ? 'garage' : 'office', canopy: 1.4, canopyC: '#5b6166', dh: 3.8 }));
    B('studio:' + id, id, { mat: 'MT', c: ['#d7d4ca', '#c9ccc9', '#d9cfbd', '#bfc4c2'][k % 4], n: 1, gf: 6.0, top: 6.2, bay: 3.2, wr: 0.62, gSill: 4.4, head: 0.4, D: 0.08, glass: '#3a4b55', mull: 1.0, plinth: ['#7e7a72', 0.9], roof: 'lowgable', roofC: ['#7d3b2c', '#5a6066', '#2f5470'][k % 3], entries: doors });
    yield;
  }
  // Chesterbrook Academy preschool: one storey of tan brick, a low hip roof, a coloured entry canopy, fenced play yard
  B('chester', PARK.chester, { mat: 'BR', c: '#b9946c', n: 1, gf: 3.8, top: 3.9, bay: 3.0, wr: 0.55, gSill: 0.7, head: 0.6, glass: '#2a3a44', frame: '#f0efe9', mull: 0.9, plinth: ['#7a6652', 0.5], roof: 'hip', roofC: '#5a4e44', pitch: 0.3, ov: 0.6, doorKind: 'office', entries: autoEntry(PARK.chester, { w: 5, canopy: 2.4, canopyC: '#2f6f8f' }) });
  yield;
  B('fsibig', PARK.fsibig, { mat: 'MT', c: '#cfcfc8', n: 1, gf: 7.0, top: 7.2, bay: 5.0, wr: 0.35, gSill: 4.8, head: 0.6, glass: '#3a4a52', roof: 'lowgable', roofC: '#8c2d24', entries: autoEntry(PARK.fsibig, { w: 5, canopy: 0 }).map(d => ({ ...d, kind: 'garage', dh: 5.0 })) });
  yield;

  // ---------------------------------------------------------------- monument signs
  // the identity mark: an orange block I (three boxes), a limestone panel lettered ILLINOIS RESEARCH PARK
  const rpPanel = R.panel('ILLINOIS RESEARCH PARK', '', { bg: '#e7e1d2', ink: '#13294b', px: 46 });
  function blockI(x, y, z, ry, s) {
    const M4 = new THREE.Matrix4().makeRotationY(ry).setPosition(x, y, z);
    for (const [w, h, yy] of [[0.9, 0.24, 0], [0.38, 0.62, 0.24], [0.9, 0.24, 0.86]]) H.add(H.MT, kit.box(w * s, h * s, 0.16, 0, yy * s, 0).applyMatrix4(M4), '#e84a27');
  }
  function monument(x, z, ry, big = true) {
    const M4 = new THREE.Matrix4().makeRotationY(ry).setPosition(x, 0, z);
    const A = (bucket, g, c) => { g.applyMatrix4(M4); H.add(H[bucket], g, c); };
    const L = big ? 10.5 : 7.5;
    A('TR', kit.box(L + 0.8, 0.25, 1.4, 0, 0, 0), '#a39d91');
    A('BR', kit.box(L, 1.35, 0.7, 0, 0.25, 0), '#8c4a36');
    A('TR', kit.box(L + 0.2, 0.14, 0.86, 0, 1.6, 0), '#d6ccb4');
    // the gabled centre pier
    const pw = 2.6, ph = big ? 2.5 : 2.2;
    A('BR', kit.box(pw, ph, 0.9, 0, 0.25, 0), '#8c4a36');
    const gs = new THREE.Shape([new THREE.Vector2(-pw / 2 - 0.12, 0), new THREE.Vector2(pw / 2 + 0.12, 0), new THREE.Vector2(0, 0.75)]);
    const gg = new THREE.ExtrudeGeometry(gs, { depth: 1.04, bevelEnabled: false }).translate(0, 0.25 + ph, -0.52); A('TR', gg.toNonIndexed(), '#d6ccb4');
    // the limestone panel on the wall and the lettering
    A('TR', kit.box(L - 3.6, 0.62, 0.06, 0, 0.62, 0.37), '#e7e1d2');
    const pf = new THREE.Vector3(0, 0.93, 0.405).applyMatrix4(M4);
    R.face(rpPanel, (L - 3.8), (L - 3.8) / 4, pf.x, pf.y, pf.z, ry);
    // the I on the pier, both faces
    for (const sd of [1, -1]) { const p = new THREE.Vector3(0, 0.6, sd * 0.53).applyMatrix4(M4); blockI(p.x, 0.62, p.z, ry, 1.65); }
    kit.collideBox(x, z, L + 0.6, 1.2, -ry, 1.8);
    // flower bed in front: a mulch crescent, low shrubs, a few bright perennials
    for (let k = -3; k <= 3; k++) { const p = new THREE.Vector3(k * L / 8, 0, 1.9 + Math.abs(k) * -0.15).applyMatrix4(M4); R.shrub(p.x, 0, p.z, 0.65, 1.1, k % 2 ? [0.82, 0.9, 0.85] : [1.15, 0.9, 0.7]); }
    const pc = new THREE.Vector3(0, 0, 1.9).applyMatrix4(M4); R.flat('pave', pc.x, pc.z, L + 1.2, 2.6, -ry, 0.04, C.mulch);
    R.addPt(x, z, L / 2 + 1);
  }
  // First and St. Mary's (south-west corner), facing the crossing; First and Hazelwood; Gerty Drive's entrance
  const monAt = (x, z, ry, big) => { const s = R.findSpot(x, z, (px, pz) => R.spotOK(px, pz, big ? 5.6 : 4.2, { road: 1.2, bld: 4, area: true }), 8); if (s) monument(s[0], s[1], ry, big); else R.log.push('monument ' + x + ',' + z); };
  monAt(-984, 1450, Math.PI * 0.75, true);
  monAt(-981, 1845, Math.PI / 2, false);
  monAt(-982, 2203, Math.PI / 2, false);
  yield;
  // stone name monuments by the main buildings' entries (low base, panel with the name)
  const NAMES = { atkins: 'Atkins Building|1800 South Oak Street', forbes: 'Forbes Natural History Building|Illinois Natural History Survey', cat: 'Caterpillar Building|1901 South First Street',
    ew: 'EnterpriseWorks|60 Hazelwood Drive', evers: 'Robert A. Evers Laboratory|', z2: 'Z-2 Building|2001 South First Street', z3: 'Info Tech Center|2021 South First Street',
    ameren: 'Ameren Building|2100 South Oak Street', regional: 'State Regional Office Building|2125 South First Street', oak2001: '2001 South Oak Street|Research Park',
    oak2109: '2109 South Oak Street|Research Park', aic: 'Administrative Information Center|50 Gerty Drive', crc: "Children's Research Center|University Primary School",
    b1: 'Illinois State Water Survey|Prairie Research Institute', chester: 'Chesterbrook Academy|Preschool', brc: 'Building Research Council|1 Saint Mary\'s Road' };
  for (const [k, txt] of Object.entries(NAMES)) {
    yield;
    const b = built.get(k); if (!b) continue;
    const ent = (b.st.entries && b.st.entries[0]) || null;
    let ex, ez, nx, nz;
    if (ent && ent.nx != null) { ex = ent.x; ez = ent.z; nx = ent.nx; nz = ent.nz; }
    else { const d = R.SHOPS.find(q => q.id === b.id); if (!d) continue; ex = d.x; ez = d.z; nx = d.nx; nz = d.nz; }
    // toward the street: walk out from the door until near a road, keep it on the lawn
    let px = ex + nx * 9, pz = ez + nz * 9;
    const nr = R.nearestRoad(px, pz, q => q.cls <= 1, 70);
    if (nr && nr.d < 40) { px = nr.px + nr.nx * (nr.R.hw + 6); pz = nr.pz + nr.nz * (nr.R.hw + 6); }
    px += nz * 6; pz -= nx * 6;   // to one side of the way in, not across it
    const s = R.findSpot(px, pz, (qx, qz) => R.spotOK(qx, qz, 1.8, { road: 2.5, bld: 3 }), 9); if (!s) continue;
    const ry = nr && nr.d < 40 ? Math.atan2(-nr.nx, -nr.nz) : Math.atan2(nx, nz);
    const [l1, l2] = txt.split('|');
    const r = R.panel(l1, l2, { bg: '#ece6d6', ink: '#1d2b45', sub: '#6a5a46', rule: '#e84a27', px: l1.length > 22 ? 34 : 42 });
    const M4 = new THREE.Matrix4().makeRotationY(ry).setPosition(s[0], 0, s[1]);
    H.add(H.TR, kit.box(3.2, 0.3, 0.75, 0, 0, 0).applyMatrix4(M4), '#a39d91');
    H.add(H.TR, kit.box(2.9, 0.95, 0.5, 0, 0.3, 0).applyMatrix4(M4), '#cfc6b1');
    H.add(H.MT, kit.box(3.0, 0.06, 0.56, 0, 1.25, 0).applyMatrix4(M4), '#3a3e42');
    for (const sd of [1, -1]) { const p = new THREE.Vector3(0, 0.78, sd * 0.255).applyMatrix4(M4); R.face(r, 2.7, 0.675, p.x, p.y, p.z, ry + (sd < 0 ? Math.PI : 0)); }
    kit.collideBox(s[0], s[1], 3.2, 0.75, -ry, 1.3); R.addPt(s[0], s[1], 2.2);
    R.shrub(s[0] - Math.cos(ry) * 2.2, 0, s[1] + Math.sin(ry) * 2.2, 0.7, 1.0, [0.85, 0.92, 0.85]);
    R.shrub(s[0] + Math.cos(ry) * 2.2, 0, s[1] - Math.sin(ry) * 2.2, 0.7, 1.0, [0.85, 0.92, 0.85]);
  }

  // ---------------------------------------------------------------- office plazas at the entries
  for (const [k, b] of built) {
    yield;
    if (k.startsWith('shed:') || k === 'core' || k === 'fsibig') continue;
    const ents = (b.st.entries || []).filter(e => e.kind === 'office' && e.nx != null);
    for (const d of R.SHOPS.filter(q => q.id === b.id)) ents.push({ x: d.x, z: d.z, nx: d.nx, nz: d.nz, w: 5 });
    for (const e of ents.slice(0, 2)) {
      const tx = -e.nz, tz = e.nx, ry = Math.atan2(e.nx, e.nz), big = !k.startsWith('studio:') && !k.startsWith('lab');
      // a paved forecourt beyond the apron, benches either side facing the walk, bins, planters, a bike rack
      const fx = e.x + e.nx * 5.6, fz = e.z + e.nz * 5.6;
      if (big && R.spotOK(fx, fz, 2.5, { bld: 1.0, road: 0.8 })) R.pad(fx, fz, (e.w || 5) + 6, 4.2, ry, '#c9c3b6', 0.035);
      for (const s of [-1, 1]) {
        const bxp = e.x + e.nx * 4.6 + tx * s * ((e.w || 5) / 2 + 2.6), bzp = e.z + e.nz * 4.6 + tz * s * ((e.w || 5) / 2 + 2.6);
        if (big) R.bench(bxp, bzp, Math.atan2(tx * -s, tz * -s), { bld: 0.8, road: 0.6 });
        if (big) R.planter(e.x + e.nx * 2.2 + tx * s * ((e.w || 5) / 2 + 1.2), e.z + e.nz * 2.2 + tz * s * ((e.w || 5) / 2 + 1.2), { bld: 0.2, road: 0.6 });
      }
      R.bins(e.x + e.nx * 2.6 + tx * ((e.w || 5) / 2 + 3.6), e.z + e.nz * 2.6 + tz * ((e.w || 5) / 2 + 3.6), ry, { bld: 0.3, road: 0.6 });
      if (big) R.rack(e.x + e.nx * 3.0 - tx * ((e.w || 5) / 2 + 6.5), e.z + e.nz * 3.0 - tz * ((e.w || 5) / 2 + 6.5), ry + Math.PI / 2, { bld: 0.3, road: 0.6 });
    }
  }
  // EnterpriseWorks' patio: umbrella tables on pavers by the brick wing
  { const b = built.get('ew'); if (b) { const ob = obb(b.ring); for (let k = 0; k < 4; k++) { const [x, z] = ob.W(ob.u0 - 6 - (k % 2) * 4, ob.v0 + 4 + Math.floor(k / 2) * 4.5); if (R.spotOK(x, z, 1.5, { bld: 0.5, road: 1 })) { R.pad(x, z, 3.8, 3.8, -ob.ang, '#bcae98', 0.04); R.umbrella(x, z, { force: true }); } } } }
  yield;

  // ---------------------------------------------------------------- the pond on First Street: riprap, fountain, prairie
  for (const a of R.AREAS) {
    if (a.cls !== 'water') continue;
    yield;
    let cx = 0, cz = 0; for (const [x, z] of a.r) { cx += x; cz += z; } cx /= a.r.length; cz /= a.r.length;
    if (!inBox(cx, cz)) continue;
    const ring = areaOf(a.r) < 0 ? a.r.slice().reverse() : a.r;
    // a riprap band of grey limestone along the waterline, a mown edge
    R.bandRing('pave', ring, -0.3, 0.9, 0.06, '#7f7a70');
    for (let i = 0; i < ring.length; i++) {
      const p = ring[i], q = ring[(i + 1) % ring.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]);
      for (let t = 0.5; t < L; t += 0.9 + R.rnd() * 0.6) {
        const j = (R.rnd() - 0.3) * 0.9, x = p[0] + (q[0] - p[0]) * t / L + (q[1] - p[1]) / L * j, z = p[1] + (q[1] - p[1]) * t / L - (q[0] - p[0]) / L * j;
        const g = new THREE.DodecahedronGeometry(0.22 + R.rnd() * 0.22, 0).scale(1.3, 0.5, 1).rotateY(R.rnd() * TAU).translate(x, 0.04, z);
        H.add(H.TR, g, R.pick(['#8f897d', '#7d776c', '#a39d90', '#6f6a61']));
      }
    }
    // prairie plantings in drifts beside the water (big bluestem gold, switchgrass green, coneflower pink)
    const A = a.A, nDrift = Math.min(28, Math.round(Math.sqrt(A) * 0.6));
    for (let k = 0; k < nDrift; k++) {
      const i = Math.floor(R.rnd() * ring.length), p = ring[i], q = ring[(i + 1) % ring.length], t = R.rnd();
      const x0 = p[0] + (q[0] - p[0]) * t, z0 = p[1] + (q[1] - p[1]) * t, dx = x0 - cx, dz = z0 - cz, dl = Math.hypot(dx, dz) || 1;
      const x = x0 + dx / dl * (2.2 + R.rnd() * 3), z = z0 + dz / dl * (2.2 + R.rnd() * 3);
      if (!R.spotOK(x, z, 0.8, { road: 0.6, bld: 2 })) continue;
      R.shrub(x, 0, z, 0.9 + R.rnd() * 0.5, 1.6 + R.rnd(), R.pick([[1.18, 1.05, 0.7], [0.95, 1.05, 0.8], [1.12, 0.92, 0.95]]));
    }
    // the fountain: a white spray plume (Research Park pond only: the bigger water)
    if (A > 2000) {
      const fx = -1048, fz = 1972, fxo = pip(fx, fz, ring) ? fx : cx, fzo = pip(fx, fz, ring) ? fz : cz;
      R.put('paint', new THREE.ConeGeometry(0.45, 3.6, 8, 1, true).translate(fxo, 1.8, fzo), '#f4f7f8');
      R.put('paint', new THREE.ConeGeometry(1.2, 1.6, 10, 1, true).translate(fxo, 0.8, fzo), '#eef3f5');
      R.put('paint', new THREE.ConeGeometry(2.2, 0.8, 12, 1, true).rotateX(Math.PI).translate(fxo, 0.42, fzo), '#e8eef0');
      R.put('paint', new THREE.CylinderGeometry(2.6, 2.6, 0.04, 14).translate(fxo, 0.05, fzo), '#dfe8ea');
      // benches on the walk round the pond, facing the water
      let nb = 0;
      for (let i = 0; i < ring.length && nb < 5; i += Math.max(1, Math.floor(ring.length / 7))) {
        const p = ring[i], dx = p[0] - cx, dz = p[1] - cz, dl = Math.hypot(dx, dz) || 1;
        const x = p[0] + dx / dl * 5.5, z = p[1] + dz / dl * 5.5;
        if (R.bench(x, z, Math.atan2(-dx, -dz), { road: 0.4, bld: 3 })) nb++;
      }
    }
  }

  // ---------------------------------------------------------------- surface lots
  const LOTS = [
    [-1107, 1639, 0.55, 'locust'], [-1165, 1487, 0.6, 'maple'], [-994, 1760, 0.65, 'locust'], [-1028, 1886, 0.6, 'orn'], [-1015, 2053, 0.55, 'locust'], [-1205, 2140, 0.45, 'maple'],
    [-1100, 2296, 0.5, 'orn'], [-1135, 1887, 0.55, 'orn'], [-1028, 2142, 0.5, 'locust'], [-1269, 2316, 0.35, 'maple'], [-1100, 1755, 0.6, 'orn'], [-1036, 2260, 0.5, 'orn'],
    [-1341, 1746, 0.4, 'maple'], [-1175, 2434, 0.5, 'orn'], [-1192, 1892, 0.5, 'orn'], [-1311, 1853, 0.5, 'orn'], [-1187, 1995, 0.5, 'orn'], [-1188, 2062, 0.5, 'orn'],
    [-1244, 2438, 0.5, 'orn'], [-1115, 2023, 0.5, 'orn'], [-1132, 2189, 0.5, 'orn'], [-1006, 2187, 0.5, 'orn'], [-1094, 2526, 0.4, 'orn'], [-1135, 2141, 0.4, 'orn'],
  ];
  const seenLot = new Set();
  for (const [x, z, fill, tk] of LOTS) { yield; const ring = R.findArea('parking', x, z); if (ring && seenLot.has(ring)) continue; if (ring) { seenLot.add(ring); try { yield* R.lot(ring, { fill, tree: tk }); } catch (e) { R.log.push('lot ' + x + ',' + z + ' ' + e.message); } } else R.log.push('no lot at ' + x + ',' + z); }

  // ---------------------------------------------------------------- Research Park wayfinding posts at the crossings
  const wf = R.big((c, x, y, w, h) => {
    c.fillStyle = '#2c3a46'; c.fillRect(x, y, w, h); c.fillStyle = '#e84a27'; c.fillRect(x, y, w, 46);
    c.font = '800 22px "Helvetica Neue", Helvetica, Arial, sans-serif'; c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('RESEARCH PARK', x + w / 2, y + 24);
    const rows = [['EnterpriseWorks', '↑'], ['Fox Drive', '←'], ['Water Survey', '↓'], ['Visitor Parking', '→']];
    c.font = '700 20px "Helvetica Neue", Helvetica, Arial, sans-serif'; c.textAlign = 'left';
    rows.forEach(([t, a], k) => { const yy = y + 80 + k * 44; c.fillStyle = '#ffffff'; c.fillText(t, x + 20, yy); c.textAlign = 'right'; c.fillStyle = '#e84a27'; c.fillText(a, x + w - 16, yy); c.textAlign = 'left'; c.fillStyle = 'rgba(255,255,255,0.18)'; c.fillRect(x + 16, yy + 20, w - 32, 2); });
  });
  for (const [x, z] of [[-1166, 1838], [-1225, 1442], [-1222, 2228], [-1140, 2236], [-1295, 2234]]) {
    yield;
    const s = R.findSpot(x, z, (px, pz) => R.spotOK(px, pz, 0.8, { road: 1.0, bld: 2 }), 8); if (!s) continue;
    const nr = R.nearestRoad(s[0], s[1], q => q.cls <= 1, 40); const ry = nr ? Math.atan2(nr.nx, nr.nz) : 0;
    const M4 = new THREE.Matrix4().makeRotationY(ry).setPosition(s[0], 0, s[1]);
    for (const sd of [-1, 1]) H.add(H.MT, kit.box(0.08, 2.5, 0.08, sd * 0.38, 0, 0).applyMatrix4(M4), '#2a2d31');
    H.add(H.MT, kit.box(0.86, 0.86, 0.06, 0, 1.45, 0).applyMatrix4(M4), '#2c3a46');
    for (const sd of [1, -1]) { const p = new THREE.Vector3(0, 1.88, sd * 0.032).applyMatrix4(M4); R.face(wf, 0.82, 0.82, p.x, p.y, p.z, ry + (sd < 0 ? Math.PI : 0)); }
    kit.collideBox(s[0], s[1], 0.9, 0.2, -ry, 2.4); R.addPt(s[0], s[1], 1.2);
  }

  // ---------------------------------------------------------------- young trees and prairie strips on the lawns
  // the park's frontage lawns along First Street and Hazelwood Drive: a loose row of young shade trees and prairie
  // grass drifts on the berms (the map already has the older street trees: only gaps are filled)
  for (const Rd of R.ROADS) {
    if (Rd.cls > 1 || !/First|Hazelwood|Oak|Gerty|Fox|Kirk|Griffith|Bailey/.test(Rd.nm)) continue;
    yield;
    for (let k = 0; k + 1 < Rd.P.length; k++) {
      const a = Rd.P[k], b = Rd.P[k + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 10) continue;
      const dx = (b[0] - a[0]) / L, dz = (b[1] - a[1]) / L;
      for (let s = 9; s < L - 6; s += 15) for (const side of [1, -1]) {
        const o = Rd.hw + (/First/.test(Rd.nm) ? 9 : 5.5), x = a[0] + dx * s - dz * o * side, z = a[1] + dz * s + dx * o * side;
        if (!R.spotOK(x, z, 2.0, { road: 2.0, bld: 6 })) continue;
        if (R.rnd() < 0.55) R.tree(x, z, 6.5 + R.rnd() * 3, R.pick(['maple', 'locust', 'orn', 'oak']), 2.2);
        else if (R.rnd() < 0.5) R.shrub(x, 0, z, 0.9, 2.2, [1.15, 1.04, 0.72]);
      }
    }
  }

  // ---------------------------------------------------------------- build the parts file and finish
  const out = yield* R.finish('research-park');
  yield;
  let parts = null;
  try { parts = yield* buildParts(kit); } catch (e) { console.error('research park parts', e); }
  yield;
  const object = new THREE.Group(); object.name = 'research-park';
  object.add(out.object);
  if (parts) { const p = yield* parts.R.finish('research-park-2'); object.add(p.object); object.userData.parts = p.object.userData; out.p2 = p; }
  object.userData.stats = out.object.userData.stats; object.userData.rejects = out.object.userData.rejects;
  const update = both(out.update, out.p2 ? out.p2.update : null);
  return { object, update };
}

function both(a, b) { return (dt, game) => { a(dt, game); if (b) b(dt, game); }; }
