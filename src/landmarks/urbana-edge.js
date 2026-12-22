// The Urbana edge (round 11): the houses, apartments and shops on the east and north rim of Urbana campustown, from
// the Ohio Street houses up Coler and Busey to the Carle campus, and along University Avenue. Each one is fitted to its
// OSM outline and dressed from Google Street View (scratchpad r11/ux/refs/NOTES.md maps every building to its photo):
//  - Houses: the American Football House (narrow white clapboard front-gable with its columned porch), the Joseph
//    Royer House (white stucco, steep red-trimmed gable, arched door, garden wall), NIKA House (cream stucco foursquare
//    under a brown hip roof, enclosed porch, rear stair), Harvest House (white foursquare, garden beds), Brown House
//    (brick bungalow with a white gable dormer), Stoughton Place (taupe Victorian joined to its flat-roofed addition).
//  - Historic houses: Reed-Sutton (buff stone Cape with gabled dormers and a garage wing) and Smith-Russell (brick and
//    cream-sided Craftsman with deep bracketed eaves); Beta Sigma Psi (tan brick Italian house with its three-arch
//    loggia and terrace) and Delta Kappa Epsilon (grey ashlar Tudor with slate cross gables and a stone bay).
//  - Apartments: Coler Crossing (red brick, stacked-stone stair tower, rust balconies), Wilson Place, the Greencrest
//    twins (slate-blue siding, white gables), 706 S Coler (Georgian brick), 801 S Coler (Tudor half-timber), the brick
//    walk-ups on Elm and Main (cedar stair), the townhouse rows north of University in green, red, blue and tan.
//  - Shops: Dutch Bros. Coffee (charcoal box, brick piers, wood soffit, patio), Taco Bell (stucco box, grey tower,
//    purple band), Hot Wok Express (dark block piers, red mansard, yellow board), Tri-Color Locksmith (white brick under a
//    weathered wood gable), Glenn Poor's TV Service (cream block, brown stripes, shake canopy on steel posts), Zarbuck
//    Chiropractic (buff brick clinic before its house); Carle's Facilities Administration and its brick service block;
//    the St. Patrick parish hall; the Europa House pavilion on its stone terraces.
// Shop doors (game.interiors.doors) each get a real entrance at the door. The map footprints keep their collision.
// Draw calls: brick, stone, glass, roof (facade kit) + parked cars = 5.
import { clearPosts } from './door-kit.js';
import { makeFacadeKit } from './facade-kit.js';
import { makeParts } from './urbana-edge-parts.js';
import { parkedCars } from './car-kit.js';

const IDS = [
  'w264252195', 'w1275406736', 'w406516979', 'w616176651', 'w616176652', 'w904629404', 'w904629513', 'w245487855', 'w904629363',
  'w605436619', 'w904628492', 'w387284213', 'w387284212', 'w406509774', 'w406509778', 'w620401479', 'w620401486', 'w1575687680',
  'w265352417', 'w265352416', 'w284332683', 'w651220221', 'w651220239', 'w651220165', 'w651220134', 'w651220162', 'w904629563',
  'w1549475895', 'w1312435599', 'w1312435594', 'w1312435607', 'w1312435600', 'w897350505', 'w387284211',
];
export const meta = { name: 'Urbana edge: houses, apartments and University Avenue shops', osm: IDS };

export function* build(kit) {
  const F = makeFacadeKit(kit);
  yield;
  const G = makeParts(F, kit);
  yield;
  const C = G.C, P = F.P;
  const K = {
    stucco: P('stone', '#efe9dc'), stuccoCr: P('stone', '#e4d8bd'), redTrim: P('stone', '#7d2a22'),
    sidW: P('stone', '#f0eee8'), lapW: P('stone', '#cfccc4'), sidTaupe: P('stone', '#b8aa93'), lapTaupe: P('stone', '#9c907c'),
    sidSlate: P('stone', '#7d8b9b'), lapSlate: P('stone', '#677483'), sidSlate2: P('stone', '#8c98a3'),
    sidSage: P('stone', '#97a392'), sidRed: P('stone', '#8a3d33'), sidBlue: P('stone', '#6a809a'), sidTan: P('stone', '#cbbd9a'),
    sidCream: P('stone', '#e6dcc0'), lapCream: P('stone', '#cdbf9f'),
    greenSh: P('stone', '#2e4a3a'), cedar: P('stone', '#a6784c'), cedarDk: P('stone', '#80603f'), woodDk: P('stone', '#4a3626'),
    stack: P('brick', '#6e6357'), stackLt: P('brick', '#a39383'), ashlar: P('brick', '#aca699'), buffStone: P('brick', '#cfbc98'), rough: P('brick', '#c2ad86'),
    brickTanOr: P('brick', '#7f4d3f'), brickWhite: P('brick', '#e6e2da'), brickBrown: P('brick', '#5e3a2c'), brickCarle: P('brick', '#7b4a39'),
    brickZar: P('brick', '#d2bb93'), brickBung: P('brick', '#7a3f2e'), brickBuff: P('brick', '#c7a983'),
    block: P('brick', '#e5dec8'), stripe: P('stone', '#6b3a26'),
    charcoal: P('stone', '#3b3f44'), greyLt: P('stone', '#a7abae'), woodSoffit: P('stone', '#a8743f'), brickPier: P('brick', '#7b4b36'),
    tbWhite: P('stone', '#d8ccb2'), tbGrey: P('stone', '#55585d'), purple: P('stone', '#6a4c9c'),
    hwBlock: P('brick', '#40465a'), hwRed: P('roof', '#b3312b'), yellow: P('stone', '#e9c64a'), red: P('stone', '#b8312b'),
    seamGrey: P('roof', '#8b9196'), seamDk: P('roof', '#55595e'), tileBr: P('roof', '#7c4535'), roofGG: P('roof', '#5f6a61'),
    shingleDk: P('roof', '#46484b'), slateT: P('roof', '#4b5057'), shingleBr: P('roof', '#5d4d42'),
    panelW: P('stone', '#ecebe6'), louvre: P('stone', '#b9bdbf'), soil: P('stone', '#4a3a2c'), gravel: P('stone', '#9e978b'),
    timber: P('stone', '#3a2b22'), halfW: P('stone', '#eee7d6'), blueSign: P('stone', '#24456e'), rust: P('stone', '#8d4a2f'),
  };
  const cars = [];
  const H = makeHelpers(F, G, C, K, kit);
  const run = (name, fn) => { try { fn(); } catch (e) { console.error('urbana-edge:', name, e); } };
  const ctx = { F, G, C, K, kit, H, cars };
  yield;
  for (const [name, fn] of Object.entries(BUILD)) { run(name, () => fn(ctx)); yield; }
  yield;
  const group = yield* F.finishSteps();
  yield;
  const pc = parkedCars(kit, cars, { seed: 41, collide: true });
  if (pc) group.add(pc.mesh);
  return { object: group };
}

// ====================================================================================== shared helpers
function makeHelpers(F, G, C, K, kit) {
  const H = {};
  H.side = (fr) => (fr.n[2] < -0.7 ? 'n' : fr.n[2] > 0.7 ? 's' : fr.n[0] > 0.7 ? 'e' : fr.n[0] < -0.7 ? 'w' : 'x');
  // siding laps on a wall face from y0 to y1 (and up a gable triangle when tri = { yE, yR, L })
  H.laps = (fr, u0, u1, y0, y1, p, step = 0.3) => { for (let y = y0 + step; y < y1 - 0.05; y += step) F.fq(p, fr, u0 + 0.06, u1 - 0.06, y, y + 0.035, -0.008); };
  H.gableLaps = (fr, L, yE, yR, p, step = 0.3) => { for (let y = yE + step; y < yR - 0.3; y += step) { const hw = (L / 2) * (1 - (y - yE) / (yR - yE)) - 0.1; if (hw > 0.2) F.fq(p, fr, L / 2 - hw, L / 2 + hw, y, y + 0.035, -0.008); } };
  // a rectangular house mass in world coords (F.site(0, 0, 0)): walls with windows on every side, roof, trim.
  // m: x0 x1 z0 z1 E yb wall upper{y,p} laps corner frieze base rows bay winO sides{n|s|e|w: {hidden, rows, us, gaps, fn, noWin}}
  //    roof{type,axis,pitch,ov,p,gableP,soffit,fascia,barge} attic(window in each gable end)
  H.mass = (m) => {
    F.site(0, 0, 0);
    const { x0, x1, z0, z1, E } = m, yb = m.yb ?? 0.5;
    const ring = F.wind(F.rr(x0, x1, z0, z1));
    const edges = G.edges(ring);
    const R = m.roof;
    let r = null;
    if (R) r = F.roof(R.p || C.shingle, x0, x1, z0, z1, E, { pitch: R.pitch ?? 0.7, ov: R.ov ?? 0.4, type: R.type || 'gable', axis: R.axis, gableP: R.gableP || (m.upper ? m.upper.p : m.wall), soffit: R.soffit ?? C.white, fascia: R.fascia ?? null });
    const out = { edges, r, E, yb, sides: {} };
    for (const e of edges) {
      const sd = H.side(e.fr), fr = e.fr, L = e.L, S = (m.sides && m.sides[sd]) || {};
      out.sides[sd] = e;
      if (S.hidden) continue;
      const yU = m.upper ? m.upper.y : null;
      if (yU != null && yU < E) { F.wall(m.wall, fr, 0, L, 0, yU); F.wall(m.upper.p, fr, 0, L, yU, E); } else F.wall(m.wall, fr, 0, L, 0, E);
      if (m.laps) H.laps(fr, 0, L, yU ?? yb, E - 0.2, m.laps);
      if (m.corner) for (const u of [0.09, L - 0.09]) F.fbox(m.corner, fr, u - 0.09, u + 0.09, yb, E, -0.06, 0.02);
      if (m.frieze) F.fbox(m.frieze, fr, -0.05, L + 0.05, E - 0.26, E, -0.06, 0.02);
      if (m.band) F.fbox(m.band.p, fr, -0.05, L + 0.05, m.band.y0, m.band.y1, -0.06, 0.02);
      F.fbox(m.base || C.concDk, fr, -0.04, L + 0.04, 0, yb, -0.05, 0.02);
      // the gable end (F.roof painted the triangle): laps, an attic window, bargeboards
      const gEnd = r && R.type !== 'hip' && ((r.axis === 'z' && (sd === 'n' || sd === 's')) || (r.axis === 'x' && (sd === 'e' || sd === 'w')));
      if (gEnd) {
        const yR = E + (L / 2) * r.pitch;
        if (m.laps && !R.gableP) H.gableLaps(fr, L, E, yR, m.laps);
        if (m.attic !== false && yR - E > 1.7 && !S.noAttic) G.fw(fr, L / 2, E + 0.35, Math.min(E + 1.55, yR - 0.55), m.atticW ?? 0.8, { frame: m.winO?.frame || C.white, mull: true, sill: m.winO?.sill });
        if (R.barge) { const ov = r.ov, yE = E - ov * r.pitch, yT = yR + 0.04; for (const s of [-1, 1]) F.beam(R.barge, fr.P(s < 0 ? -ov : L + ov, yE - 0.02, -ov - 0.03), fr.P(L / 2, yT, -ov - 0.03), 0.26, 0.1, fr.n); }
      }
      const gaps = S.gaps || [];
      const rows = S.rows || m.rows;
      if (rows && !S.noWin && L > 1.6) {
        let us = S.us;
        if (!us) { const bay = S.bay || m.bay || 2.8, mg = Math.min(1.0, L * 0.2), nb = Math.max(1, Math.round((L - 2 * mg) / bay)), b = (L - 2 * mg) / nb; us = []; for (let k = 0; k < nb; k++) us.push(mg + b * (k + 0.5)); }
        for (const u of us) for (const rw of rows) {
          if (rw.y0 < (m.gapTop ?? 3.2) && gaps.some(([a, b]) => u + rw.w / 2 > a && u - rw.w / 2 < b)) continue;
          if (rw.pair) { G.fw(fr, u - rw.w / 2 - 0.1, rw.y0, rw.y1, rw.w, { ...m.winO, ...rw.o }); G.fw(fr, u + rw.w / 2 + 0.1, rw.y0, rw.y1, rw.w, { ...m.winO, ...rw.o }); }
          else G.fw(fr, u, rw.y0, rw.y1, rw.w, { ...m.winO, ...rw.o });
        }
      }
      if (S.fn) S.fn(fr, L, e, out);
    }
    return out;
  };
  // G.block with the street front given as a world direction (fd: [x, z]): picks the longest edge facing that way
  H.blk = (spec) => {
    if (spec.fd) {
      const fp = kit.footprint(spec.id); if (!fp) return null;
      const phi = spec.phi ?? F.phiOf(spec.id);
      F.site(fp.cx, fp.cz, phi);
      const edges = G.edges(F.wind(spec.ringW ? F.ringL(spec.ringW) : F.fp(spec.id)));
      const c = Math.cos(phi), s = Math.sin(phi);
      let best = null, bs = -1;
      for (const e of edges) { const wx = e.fr.n[0] * c + e.fr.n[2] * s, wz = -e.fr.n[0] * s + e.fr.n[2] * c, dt = wx * spec.fd[0] + wz * spec.fd[1]; if (dt > 0.6 && dt * e.L > bs) { bs = dt * e.L; best = e; } }
      if (best) spec = { ...spec, frontEdge: best.i };
    }
    return G.block(spec);
  };
  // a front door with a frame and a little glass, on wall frame fr at u, from y0; dep: the face it stands on (a shopfront's
  // glass layers, say), so its own layers stay in front of them
  H.door = (fr, u, y0, { w = 1.0, h = 2.2, p = C.door, frame = C.white, glass = true, arch = false, dep = 0 } = {}) => {
    F.noteDoor(fr, u, y0); F.fq(frame, fr, u - w / 2 - 0.12, u + w / 2 + 0.12, y0, y0 + h + 0.12, dep - 0.012);
    F.fq(p, fr, u - w / 2, u + w / 2, y0, y0 + h, dep - 0.03);
    if (arch) F.fpoly(p, fr, Array.from({ length: 9 }, (_, k) => [u + Math.cos(k / 8 * Math.PI) * w / 2, y0 + h + Math.sin(k / 8 * Math.PI) * w / 2]), dep - 0.03);
    if (glass) F.fq(F.GL, fr, u - w / 2 + 0.15, u + w / 2 - 0.15, y0 + h * 0.62, y0 + h - 0.15, dep - 0.04);
    F.fq(C.alu, fr, u + w / 2 - 0.2, u + w / 2 - 0.12, y0 + 0.95, y0 + 1.05, dep - 0.05);
  };
  // a porch before wall frame fr over u0..u1, dp deep: deck at yb, columns, beam, a roof (shed | hip | flat), railings,
  // steps at su (width sw); enclosed: low walls with windows between the columns
  H.porch = (fr, u0, u1, dp, o = {}) => {
    const yb = o.yb ?? 0.5, h = o.h ?? 2.8, colP = o.colP || C.white, trim = o.trim || C.white, roofP = o.roofP || C.shingle;
    const su = o.su ?? (u0 + u1) / 2, sw = o.sw ?? 1.6;
    F.fbox(o.deckP || C.paveDk, fr, u0, u1, 0, yb, -dp, 0.02);
    F.fq(o.skirt || C.shadow, fr, u0, u1, 0.05, yb - 0.08, -dp - 0.012);
    const n = o.cols ?? Math.max(2, Math.round((u1 - u0) / 2.4) + 1);
    const cs = clearPosts(Array.from({ length: n }, (_, k) => u0 + 0.18 + k * (u1 - u0 - 0.36) / (n - 1)), su, sw / 2 + 0.1);
    for (const u of cs) {
      if (o.round) { const q = fr.P(u, 0, -dp + 0.2); F.cyl(colP, 0.09, 0.11, h - yb, q[0], yb, q[2], 8); }
      else F.fbox(colP, fr, u - 0.1, u + 0.1, yb, h, -dp + 0.1, -dp + 0.3);
      const q = fr.P(u, 0, -dp + 0.2); kit.collideCircle(...F.W(q[0], q[2]), 0.15, h);
    }
    F.fbox(trim, fr, u0 - 0.05, u1 + 0.05, h, h + 0.28, -dp, -dp + 0.3);
    const pitch = o.pitch ?? 0.32, ov = 0.3, yo = h + 0.28, yi = yo + (dp + ov) * pitch;
    if (o.roof !== 'flat') {
      F.sheet(roofP, fr.P(u0 - ov, yo, -dp - ov), fr.P(u1 + ov, yo, -dp - ov), fr.P(u1 + ov, yi, 0), fr.P(u0 - ov, yi, 0), [fr.n[0], 1, fr.n[2]]);
      if (o.roof === 'hip') {
        F.tri(roofP, fr.P(u0 - ov, yo, -dp - ov), fr.P(u0 - ov, yi, 0), fr.P(u0 - ov - (dp + ov) * 0.9, yo, 0), [-fr.d[0], 1, -fr.d[2]]);
        F.tri(roofP, fr.P(u1 + ov, yo, -dp - ov), fr.P(u1 + ov + (dp + ov) * 0.9, yo, 0), fr.P(u1 + ov, yi, 0), [fr.d[0], 1, fr.d[2]]);
      } else for (const s of [-1, 1]) { const uu = s < 0 ? u0 - ov : u1 + ov; F.tri(trim, fr.P(uu, yo, -dp - ov), fr.P(uu, yo, 0), fr.P(uu, yi, 0), [fr.d[0] * s, 0, fr.d[2] * s]); }
      F.fq(trim, fr, u0 - ov, u1 + ov, yo - 0.18, yo, -dp - ov - 0.01);
    } else {
      F.fbox(trim, fr, u0 - 0.2, u1 + 0.2, yo, yo + 0.3, -dp - 0.2, 0.02);
      F.hq(C.membDk, fr, u0 - 0.15, u1 + 0.15, yo + 0.31, -dp - 0.15, 0, 1);
      if (o.balc) { F.fbox(trim, fr, u0 - 0.1, u1 + 0.1, yo + 1.2, yo + 1.28, -dp - 0.1, -dp); for (let u = u0; u <= u1; u += 0.2) F.fbox(trim, fr, u - 0.025, u + 0.025, yo + 0.3, yo + 1.2, -dp - 0.07, -dp - 0.02); }
    }
    F.hq(o.ceil || trim, fr, u0, u1, h - 0.01, -dp, 0, -1);
    if (o.enclosed) {
      for (let k = 0; k + 1 < cs.length; k++) {
        const a = cs[k] + 0.1, b = cs[k + 1] - 0.1;
        if (o.steps !== false && su > a && su < b) { H.door(fr, su, yb, { w: 0.9, h: 2.0, p: o.doorP || C.door, frame: trim }); F.fq(o.wallP || trim, fr, a, su - 0.6, yb, yb + 0.85, -dp + 0.18); F.fq(o.wallP || trim, fr, su + 0.6, b, yb, yb + 0.85, -dp + 0.18); continue; }
        F.fq(o.wallP || trim, fr, a, b, yb, yb + 0.85, -dp + 0.18);
        F.fq(trim, fr, a, b, yb + 0.85, yb + 0.95, -dp + 0.17);
        F.fq(F.GL, fr, a + 0.05, b - 0.05, yb + 0.95, h - 0.15, -dp + 0.2);
        F.fq(trim, fr, (a + b) / 2 - 0.03, (a + b) / 2 + 0.03, yb + 0.95, h - 0.15, -dp + 0.19);
      }
      for (const s of [0, 1]) { const g = F.frame(...(() => { const q = fr.P(s ? u1 : u0, 0, s ? -dp : 0); return [q[0], q[2]]; })(), s ? fr.d[0] : -fr.d[0], s ? fr.d[2] : -fr.d[2]); F.wall(o.wallP || trim, g, 0, dp, yb, yb + 0.9); F.fq(F.GL, g, 0.25, dp - 0.25, yb + 0.95, h - 0.15, -0.01); F.wall(trim, g, 0, dp, h - 0.15, h); }
    } else if (o.rail !== false) {
      const rp = o.railP || trim;
      const runs = [[u0 + 0.1, su - sw / 2], [su + sw / 2, u1 - 0.1]];
      for (const [a, b] of runs) {
        if (b - a < 0.3) continue;
        F.fbox(rp, fr, a, b, yb + 0.82, yb + 0.9, -dp + 0.12, -dp + 0.2);
        F.fbox(rp, fr, a, b, yb + 0.06, yb + 0.12, -dp + 0.12, -dp + 0.2);
        for (let u = a + 0.12; u < b - 0.05; u += 0.16) F.fbox(rp, fr, u - 0.02, u + 0.02, yb + 0.12, yb + 0.82, -dp + 0.14, -dp + 0.18);
      }
      for (const s of [-1, 1]) { const uu = s < 0 ? u0 + 0.12 : u1 - 0.12; F.fbox(rp, fr, uu - 0.04, uu + 0.04, yb + 0.82, yb + 0.9, -dp + 0.2, -0.05); F.fbox(rp, fr, uu - 0.02, uu + 0.02, yb, yb + 0.85, -dp + 0.3, -0.1); }
    }
    let foot = -dp;
    if (o.steps !== false && yb > 0.1) { const ns = Math.max(1, Math.round(yb / 0.17)); F.steps(o.stepP || C.conc, fr, su - sw / 2, su + sw / 2, yb, ns, 0.28, -dp); foot = -dp - ns * 0.28; }
    G.fcol(fr, u0, u1, -dp, 0, yb + 0.02);
    return foot;
  };
  // a picnic table (top, benches, legs) at world x, z turned ang
  H.picnic = (x, z, ang, p = C.wood, legP = C.metal) => {
    F.site(x, z, ang);
    F.box(p, -0.9, 0.9, 0.72, 0.77, -0.38, 0.38);
    for (const s of [-1, 1]) F.box(p, -0.9, 0.9, 0.42, 0.46, s * 0.62 - 0.14, s * 0.62 + 0.14);
    for (const s of [-1, 1]) { F.box(legP, s * 0.65 - 0.03, s * 0.65 + 0.03, 0, 0.75, -0.75, 0.75); }
    F.site(0, 0, 0);
    kit.collideBox(x, z, 1.9, 1.6, -ang, 0.78);
  };
  // a raised garden bed of boards (world centre, w x d)
  H.bed = (x, z, w, d, ang = 0) => {
    F.site(x, z, ang);
    F.box(C.wood, -w / 2, w / 2, 0, 0.42, -d / 2, d / 2);
    F.box(K.soil, -w / 2 + 0.06, w / 2 - 0.06, 0.42, 0.44, -d / 2 + 0.06, d / 2 - 0.06);
    F.site(0, 0, 0);
    kit.collideBox(x, z, w, d, -ang, 0.42);
    for (let k = 0; k < Math.floor(w / 1.1); k++) { const [wx, wz] = [x + Math.cos(-ang) * (-w / 2 + 0.6 + k * 1.1), z + Math.sin(-ang) * (-w / 2 + 0.6 + k * 1.1)]; kit.shrub(wx, 0.42, wz, 0.45, 0.6, [0.95, 1.1, 0.85]); }
  };
  // a parked car at world x, z if the spot is clear of roads and buildings
  H.car = (cars, x, z, ang) => { if (G.roadDist(x, z, 0, 2) > 0.6 && G.bldDist(x, z) > 1.4) cars.push({ x, y: 0.02, z, ang }); };
  // a picket fence from a to b (world), h tall
  H.fence = (a, b, h = 1.0, p = C.wood) => {
    F.site(0, 0, 0);
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]), dx = (b[0] - a[0]) / L, dz = (b[1] - a[1]) / L, ang = Math.atan2(dz, dx);
    for (const y of [0.3, h - 0.2]) F.beam(p, [a[0], y, a[1]], [b[0], y, b[1]], 0.05, 0.08);
    for (let t = 0; t <= L; t += 0.16) { const x = a[0] + dx * t, z = a[1] + dz * t; F.boxr(p, x, z, 0.09, 0.025, 0, h - (Math.floor(t / 0.16) % 2 ? 0.05 : 0), -ang); }
    kit.collideBox((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, L, 0.12, ang, h);
  };
  return H;
}

// ====================================================================================== the buildings
const BUILD = {
  // ---------------------------------------------------------------- Europa House pavilion (603 S Busey)
  europa({ F, G, C, K, kit }) {
    const fp = kit.footprint('w264252195'); if (!fp) return;
    F.site(0, 0, 0);
    const ring = F.wind(fp.outer.map(p => [p[0], p[1]]));
    const yb = 1.3, E = yb + 3.0;
    F.ext(K.rough, kit.offset(ring, 0.5), 0, yb - 0.12);
    F.ext(C.lsd, kit.offset(ring, 0.6), yb - 0.12, yb);
    for (const e of G.edges(ring)) {
      const fr = e.fr, L = e.L;
      F.wall(K.stuccoCr, fr, 0, L, yb, E);
      F.fbox(K.woodDk, fr, -0.05, L + 0.05, E - 0.42, E, -0.1, 0.02);
      if (L > 2.2) {
        F.fq(K.woodDk, fr, 0.25, L - 0.25, yb + 2.0, E - 0.48, -0.01);
        F.fq(F.GL, fr, 0.33, L - 0.33, yb + 2.08, E - 0.56, -0.02);
        for (let u = 0.33 + 0.75; u < L - 0.5; u += 0.75) F.fq(K.woodDk, fr, u - 0.035, u + 0.035, yb + 2.08, E - 0.56, -0.025);
        G.fw(fr, L / 2, yb + 0.45, yb + 1.75, Math.min(1.3, L - 1.3), { frame: K.woodDk, mull: true, sill: C.lsd });
      }
    }
    F.flatPoly(C.membDk, ring, E + 0.01);
    F.ext(K.woodDk, kit.offset(ring, 0.12), E - 0.05, E + 0.25);
    // stone terraces stepping down to Busey, inset with planting pockets, a stair with white pipe rails on the north
    const tiers = [[797.8, -73.2, -53.6, 0.44], [796.2, -72.6, -54.2, 0.88], [794.6, -72.0, -54.8, yb]];
    for (const [xe, za, zb, h] of tiers) {
      F.box(K.rough, 784.0, xe, 0, h - 0.08, za, zb);
      F.box(C.lsd, 784.0, xe + 0.06, h - 0.08, h, za - 0.06, zb + 0.06);
      for (let z = za + 2.2; z < zb - 2; z += 4.4) F.box(P_('#7d4a36', F), xe - 0.01, xe + 0.01, h * 0.25, h * 0.75, z - 0.8, z + 0.8);
      kit.collideBox((784 + xe) / 2, (za + zb) / 2, xe - 784, zb - za, 0, h);
      for (let z = za + 1.6; z < zb - 1; z += 3.1) kit.shrub(xe - 0.6, h, z, 0.55, 0.9, G.BOXW);
    }
    { const fr = F.frame(794.6, -55.0, 1, 0); F.steps(C.lsd, fr, 0, 1.8, yb, 4, 0.8, 0); for (const z of [-55.05, -56.75]) F.rail(C.white, [797.8, z], [794.6, z], [0.06, yb + 0.02], 0.95); }
    G.walk(F.frame(797.8, -54.8, 1, 0), 0.9, 1.8, 0, 8);
  },

  // ---------------------------------------------------------------- NIKA House (810 W Oregon)
  nika({ F, G, C, K, kit, H }) {
    if (!kit.footprint('w1275406736')) return;
    const wall = K.stuccoCr, trim = C.white;
    const rows = [{ y0: 1.35, y1: 2.65, w: 1.0 }, { y0: 3.75, y1: 4.85, w: 1.0 }];
    const m = H.mass({
      x0: 692.2, x1: 706.3, z0: -42.4, z1: -29.0, E: 5.5, yb: 0.5, wall, frieze: K.woodDk, base: K.rough, rows, bay: 3.4,
      winO: { frame: C.white, mull: true, sill: C.lsd }, roof: { type: 'hip', pitch: 0.3, ov: 1.0, p: K.tileBr, soffit: K.woodDk },
      sides: {
        s: { gaps: [[2.0, 9.0]], fn: (fr, L) => {
          // the enclosed porch across the west half of the front, the door under a hip hood on the east half
          H.porch(fr, 0.3, 7.6, 2.6, { yb: 0.5, h: 2.7, enclosed: true, wallP: wall, trim, roof: 'flat', su: 5.2, cols: 4 });
          H.door(fr, 9.6, 0.5, { w: 1.0, h: 2.1, p: C.door, frame: trim });
          F.fbox(K.tileBr, fr, 8.6, 10.6, 2.85, 3.0, -1.1, 0.02); F.fbox(K.woodDk, fr, 8.6, 10.6, 2.75, 2.85, -1.1, 0.02);
          F.steps(C.conc, fr, 8.9, 10.3, 0.5, 3, 0.3, 0); G.walk(fr, 9.6, 1.4, -0.9, 30);
        } },
        e: { fn: (fr, L) => {
          // exterior wood stair up to the second floor
          for (let k = 0; k < 12; k++) { const y = 0.25 + k * 0.27, u = 1.2 + k * 0.3; F.fbox(K.cedar, fr, u - 0.17, u + 0.17, y - 0.05, y, -1.5, -0.4); }
          F.fbox(K.cedar, fr, 4.9, 6.6, 3.3, 3.4, -1.6, -0.1);
          F.beam(K.cedarDk, fr.P(1.0, 1.1, -1.55), fr.P(4.9, 4.3, -1.55), 0.06, 0.08); F.beam(K.cedarDk, fr.P(4.9, 4.3, -1.6), fr.P(6.6, 4.3, -1.6), 0.06, 0.08);
          for (const u of [1.0, 4.9, 6.6]) F.fbox(K.cedarDk, fr, u - 0.06, u + 0.06, 0, u === 1.0 ? 1.1 : 4.3, -1.6, -1.48);
          H.door(fr, 5.75, 3.4, { w: 0.85, h: 1.9, p: C.door, frame: C.white });
          G.fcol(fr, 1.0, 6.6, -1.6, -0.1, 1.0);
        } },
      },
    });
    // a small hip dormer and the brick chimney
    F.dormer(m.sides.s.fr, 7.0, 5.75, 1.8, 0.6, 0.9, { wallP: wall, roofP: K.tileBr, trimP: trim, pitchBack: 0.3, yEave: 5.5, rp: 0.3 });
    F.chimney(C.brickRd, C.lsd, 703.6, -39.0, 0.9, 0.7, 4.5, 8.4);
    // the low stucco garage wing on Lincoln with its red door
    H.mass({
      x0: 689.0, x1: 700.4, z0: -50.4, z1: -41.0, E: 3.3, yb: 0.2, wall, frieze: K.woodDk, base: C.concDk,
      rows: [{ y0: 1.2, y1: 2.3, w: 1.0 }], winO: { frame: C.white, sill: C.lsd }, roof: { type: 'hip', pitch: 0.35, ov: 0.4, p: K.tileBr, soffit: K.woodDk },
      sides: { s: { hidden: false, noWin: true }, w: { gaps: [[3.0, 6.0]], fn: (fr) => { H.door(fr, 4.5, 0.2, { w: 1.0, h: 2.1, p: K.redTrim, frame: C.white, glass: false }); G.walk(fr, 4.5, 1.2, 0, 12); } } },
    });
    F.site(0, 0, 0);
    G.sign(F.frame(684.6, -20.2, -0.7, 0.7), 0, -0.6, ['NIKA HOUSE', 'ORTHODOX CHRISTIAN', 'STUDENT CENTER'], { h: 1.3 });
    for (const [x, z] of [[687, -24], [711, -24], [711, -45]]) G.tree(x, z, 10, 'maple');
  },

  // ---------------------------------------------------------------- the Joseph Royer House (801 W Oregon)
  royer({ F, G, C, K, kit, H }) {
    if (!kit.footprint('w406516979')) return;
    const wall = K.stucco, red = K.redTrim;
    const wo = { frame: red, mull: true, sill: C.lsd };
    const main = H.mass({
      x0: 778.8, x1: 786.2, z0: 6.7, z1: 27.4, E: 5.6, yb: 0.55, wall, base: K.stucco, frieze: null,
      rows: [{ y0: 1.4, y1: 2.8, w: 0.95 }, { y0: 3.8, y1: 5.0, w: 0.9 }], winO: wo, bay: 3.2, attic: false,
      roof: { type: 'gable', axis: 'z', pitch: 1.15, ov: 0.45, p: C.slateDk, soffit: red, barge: red },
      sides: {
        n: { us: [1.5, 5.9], gaps: [[2.6, 4.8]], fn: (fr, L) => {
          // arched dark-red door, the balcony window above it, the gable vent
          H.door(fr, L / 2, 0.55, { w: 1.1, h: 2.0, p: red, frame: C.lsd, glass: false, arch: true });
          F.archBand(C.lsd, fr, L / 2, 2.55, 0.55, 0.75, 0.08);
          G.fw(fr, L / 2, 3.9, 5.1, 1.1, { frame: red, mull: true });
          F.fbox(red, fr, L / 2 - 0.9, L / 2 + 0.9, 3.75, 3.85, -0.6, 0.02);
          for (let u = L / 2 - 0.85; u <= L / 2 + 0.86; u += 0.17) F.fbox(red, fr, u - 0.02, u + 0.02, 3.85, 4.6, -0.58, -0.54);
          F.fbox(red, fr, L / 2 - 0.9, L / 2 + 0.9, 4.58, 4.66, -0.6, -0.5);
          G.fw(fr, L / 2, 6.6, 7.6, 0.5, { frame: red });
          F.steps(C.conc, fr, L / 2 - 1.0, L / 2 + 1.0, 0.55, 3, 0.3, 0); G.walk(fr, L / 2, 1.3, -0.9, 20);
        } },
      },
    });
    // the east wing (lower, gabled across) and the little west bay
    H.mass({ x0: 786.2, x1: 792.8, z0: 8.7, z1: 15.1, E: 3.6, yb: 0.55, wall, base: K.stucco, rows: [{ y0: 1.4, y1: 2.7, w: 1.0 }], winO: wo, attic: false,
      roof: { type: 'gable', axis: 'x', pitch: 0.9, ov: 0.35, p: C.slateDk, soffit: red, barge: red }, sides: { w: { hidden: true } } });
    H.mass({ x0: 776.3, x1: 778.8, z0: 13.0, z1: 17.2, E: 2.9, yb: 0.55, wall, base: K.stucco, rows: [{ y0: 1.2, y1: 2.4, w: 1.4 }], winO: wo,
      roof: { type: 'hip', pitch: 0.5, ov: 0.3, p: C.slateDk, soffit: red }, sides: { e: { hidden: true } } });
    F.chimney(wall, C.lsd, 782.5, 22.0, 0.9, 0.8, 5.0, 10.6);
    // the low stucco garden wall along the front walk
    F.site(0, 0, 0);
    for (const [a, b] of [[774.5, 781.1], [783.9, 794.5]]) { F.box(K.stucco, a, b, 0, 0.75, 2.3, 2.6); F.box(C.lsd, a - 0.05, b + 0.05, 0.75, 0.83, 2.25, 2.65); kit.collideBox((a + b) / 2, 2.45, b - a, 0.3, 0, 0.83); }
    G.hedge(main.sides.n.fr, 0.4, 7.0, [[2.6, 4.8]], { t: G.BOXW, h: 0.7 });
    for (const [x, z] of [[773, 4], [797, 3]]) G.tree(x, z, 11, 'oak');
  },

  // ---------------------------------------------------------------- the American Football House (704 W High, 1893)
  afh({ F, G, C, K, kit, H }) {
    if (!kit.footprint('w904629363')) return;
    const m = H.mass({
      x0: 901.3, x1: 908.3, z0: -296.0, z1: -283.5, E: 5.7, yb: 0.6, wall: K.sidW, laps: K.lapW, corner: C.white, frieze: C.white,
      rows: [{ y0: 1.4, y1: 2.9, w: 0.85 }, { y0: 3.9, y1: 5.2, w: 0.85 }], winO: { frame: C.white, rail: 0.5, sill: C.white, shut: null }, bay: 2.6, atticW: 0.7,
      roof: { type: 'gable', axis: 'z', pitch: 1.0, ov: 0.35, p: C.shingle, soffit: C.white, barge: C.white },
      sides: { s: { us: [1.6, 5.2], gaps: [[0.6, 2.6]], fn: (fr, L) => {
        H.door(fr, 1.6, 0.6, { w: 0.95, h: 2.15, p: C.white, frame: C.white });
        const foot = H.porch(fr, -0.15, L + 0.15, 2.3, { yb: 0.6, h: 2.9, cols: 4, roof: 'hip', roofP: C.shingle, su: 1.6, sw: 1.3 });
        G.walk(fr, 1.6, 1.2, foot, 22);
      } } },
    });
    F.site(0, 0, 0);
    G.pad(C.conc, F.frame(901.3, -296.0, -1, 0), 1.0, 25.0, 0.3, -3.0, 0.04);
    G.hedge(m.sides.s.fr, 3.0, 6.8, [], { t: G.BOXW, h: 0.7, dep: -2.9 });
    G.tree(911, -279, 9, 'maple');
  },

  // ---------------------------------------------------------------- Harvest House (702 W Washington)
  harvest({ F, G, C, K, kit, H }) {
    if (!kit.footprint('w605436619')) return;
    const m = H.mass({
      x0: 928.6, x1: 941.2, z0: 176.6, z1: 187.5, E: 6.3, yb: 0.6, wall: K.sidW, laps: K.lapW, corner: C.white, frieze: C.white,
      rows: [{ y0: 1.4, y1: 2.9, w: 0.95 }, { y0: 4.1, y1: 5.5, w: 0.95 }], winO: { frame: C.white, rail: 0.5, sill: C.white }, bay: 3.0,
      roof: { type: 'hip', pitch: 0.5, ov: 0.6, p: K.roofGG, soffit: C.white },
      sides: { s: { gaps: [[4.5, 8.0]], fn: (fr, L) => {
        H.door(fr, 6.3, 0.6, { w: 1.0, h: 2.15, p: C.door, frame: C.white });
        const foot = H.porch(fr, 1.4, 11.2, 2.0, { yb: 0.6, h: 2.9, cols: 4, roof: 'shed', roofP: K.roofGG, su: 6.3, sw: 1.4, railP: C.white });
        G.walk(fr, 6.3, 1.2, foot, 16);
      } } },
    });
    F.dormer(m.sides.s.fr, 6.3, 6.7, 2.6, 0.95, 0.5, { wallP: K.sidW, roofP: K.roofGG, trimP: C.white, pitchBack: 0.5, yEave: 6.3, rp: 0.45 });
    F.chimney(C.brickRd, C.lsd, 938.6, 179.5, 0.8, 0.8, 5.0, 9.4);
    // the vegetable garden in the front yard
    for (const [x, z, w, d] of [[931.0, 194.0, 2.6, 1.2], [935.6, 194.6, 2.0, 1.2], [939.6, 194.2, 2.4, 1.1]]) if (G.roadDist(x, z, 0, 8) > 1.5) H.bed(x, z, w, d, 0);
  },

  // ---------------------------------------------------------------- Brown House (703 S Coler)
  brown({ F, G, C, K, kit, H }) {
    if (!kit.footprint('w904628492')) return;
    const m = H.mass({
      x0: 928.8, x1: 940.7, z0: 30.0, z1: 39.3, E: 3.5, yb: 0.7, wall: K.brickBung, base: K.brickBung, frieze: C.white,
      rows: [{ y0: 1.5, y1: 2.9, w: 1.0 }], winO: { frame: C.white, mull: true, sill: C.lsd }, bay: 2.8, atticW: 1.0,
      roof: { type: 'gable', axis: 'x', pitch: 0.95, ov: 0.45, p: C.shingle, soffit: C.white, barge: C.white, gableP: K.sidCream },
      sides: { e: { noAttic: true, noWin: true, fn: (fr, L) => {
        // the white-trimmed triple window in the gable, the enclosed porch on its brick base
        for (const s of [-1.05, 0, 1.05]) G.fw(fr, L / 2 + s, 4.1, 5.4, 0.85, { frame: C.white, mull: true, rail: 0.35 });
        F.fbox(C.white, fr, L / 2 - 1.7, L / 2 + 1.7, 3.85, 4.0, -0.12, 0.02);
        H.porch(fr, 0.3, L - 0.3, 2.2, { yb: 0.7, h: 2.8, enclosed: true, wallP: K.brickBung, trim: C.white, roof: 'shed', roofP: C.shingle, su: 3.0, cols: 4, doorP: P_('#c8c37a', F) });
        G.walk(fr, 3.0, 1.2, -3.3, 18);
      } } },
    });
    F.chimney(K.brickBung, C.lsd, 933.0, 30.4, 0.9, 0.6, 3.0, 8.6);
    G.hedge(m.sides.e.fr, 4.5, 8.8, [], { dep: -2.9, h: 0.8 });
  },

  // ---------------------------------------------------------------- Stoughton Place (704 W Stoughton)
  stoughton({ F, G, C, K, kit, H }) {
    const id = 'w245487855'; if (!kit.footprint(id)) return;
    let fe = null;
    H.blk({
      id, fd: [0, 1], n: 2, fh: 2.9, yb: 0.5, gh: 2.9, E: 6.4, wall: K.sidTaupe, door: false,
      win: { w: 0.95, h: 1.45, s: 0.85, bay: 2.7, frame: C.white, rail: 0.5, sill: C.white },
      base: { h: 0.5, p: C.concDk }, roof: { type: 'fascia', cope: C.white, p: C.membDk },
      edge: (e, c) => { fe = c.front; H.laps(e.fr, 0, e.L, 0.5, 6.0, K.lapTaupe); for (const u of [0.08, e.L - 0.08]) F.fbox(C.white, e.fr, u - 0.08, u + 0.08, 0.5, 6.2, -0.06, 0.02); return false; },
      skip: (e, k, f, u) => e === fe && f === 0 && u > e.L - 9.4 && u < e.L - 5.4,
      after: (c) => {
        // the old Victorian at the east end: steep front gable over the street front, the red door under a porch roof
        const fr = c.front.fr, L = c.front.L;
        let x1 = -1e9, z1 = -1e9; for (const [x, z] of c.ring) { x1 = Math.max(x1, x); z1 = Math.max(z1, z); }
        F.roof(C.shingle, x1 - 8.4, x1, z1 - 13, z1, c.E, { pitch: 1.1, ov: 0.35, type: 'gable', axis: 'z', gableP: K.sidTaupe, soffit: C.white });
        G.fw(fr, L - 4.2, c.E + 0.5, c.E + 1.8, 0.85, { frame: C.white, mull: true, rail: 0.45 });
        F.fbox(C.white, fr, L - 8.6, L - 8.4, 0.5, c.E, -0.08, 0.02);
        H.door(fr, L - 7.0, 0.5, { w: 1.0, h: 2.15, p: K.redTrim, frame: C.white });
        const foot = H.porch(fr, L - 8.3, L - 5.7, 1.6, { yb: 0.5, h: 2.8, cols: 2, roof: 'hip', roofP: C.shingle, su: L - 7.0, sw: 1.2, rail: false });
        G.walk(fr, L - 7.0, 1.3, foot, 26);
        // the shed-roofed bay on the Victorian's east side
        const ee = c.edges.filter(q => q.fr.n[0] > 0.8 && q.L > 8)[0];
        if (ee) { const a = ee.L * 0.3; F.fbox(K.sidTaupe, ee.fr, a, a + 2.6, 0.5, 3.2, -0.9, 0.02); F.quad(C.shingle, ee.fr.P(a - 0.1, 3.2, -1.05), ee.fr.P(a + 2.7, 3.2, -1.05), ee.fr.P(a + 2.7, 3.7, 0.05), ee.fr.P(a - 0.1, 3.7, 0.05), [ee.fr.n[0], 1, ee.fr.n[2]]); G.fw({ ...ee.fr, P: (u, y, d) => ee.fr.P(u, y, d - 0.9) }, a + 1.3, 1.4, 2.7, 1.3, { frame: C.white, mull: true }); }
        G.hedge(fr, L - 5.2, L - 0.8, [], { t: G.BOXW, h: 0.8 });
      },
    });
  },

  // ---------------------------------------------------------------- Coler Crossing (701 W Green)
  colerCrossing({ F, G, C, K, kit, H }) {
    const STN = K.stackLt, RAIL = K.rust, LS = C.lsd, a = 1.6, b = 5.4;
    const bays = (L) => { const m = Math.min(1.0, L * 0.2), nb = Math.max(1, Math.round((L - 2 * m) / 2.9)), w = (L - 2 * m) / nb; return Array.from({ length: nb }, (_, k) => [k, m + w * (k + 0.5)]); };
    let fe = null;
    H.blk({
      id: 'w616176652', fd: [0, -1], n: 3, fh: 2.95, yb: 0.45, gh: 2.95, E: 9.9, wall: C.brickRd, door: false,
      win: { w: 1.1, h: 1.5, s: 0.85, bay: 2.9, frame: C.white, rail: 0.5, sill: LS },
      base: { h: 0.95, p: LS }, bands: [{ y0: 3.25, y1: 3.45, p: LS }, { y0: 6.2, y1: 6.4, p: LS }, { y0: 9.3, y1: 9.5, p: LS }],
      roof: { type: 'hip', pitch: 0.4, cap: 4, p: C.shingle, soffit: C.white, fascia: C.white },
      balc: { every: 2, off: 1, edges: 'fn', fn: (e, c) => e === c.front, p: LS, rail: RAIL, from: 0, w: 2.5, d: 1.1, panel: RAIL, glass: true },
      skip: (e, k, f, u) => e === fe && u > a - 0.7 && u < b + 0.7,
      edge: (e, c) => {
        fe = c.front;
        if (e !== c.front) return false;
        const fr = e.fr, E = c.E;
        // stacked-stone piers framing each column of balconies
        for (const [k, u] of bays(e.L)) if (k % 2 === 1 && !(u > a - 0.7 && u < b + 0.7)) for (const s of [-1, 1]) F.fbox(STN, fr, u + s * 1.35 - 0.25, u + s * 1.35 + 0.25, 0, E - 0.1, -1.2, 0.02);
        // the stacked-stone stair tower with its tall glazed panel, the hip-roofed entry canopy over white double doors
        F.fbox(STN, fr, a, b, 0, E + 0.9, -0.6, 0.02);
        F.fbox(LS, fr, a - 0.1, b + 0.1, E + 0.9, E + 1.08, -0.72, 0.02);
        const g0 = a + 0.55, g1 = b - 0.55, y0 = 3.4, y1 = E - 0.2;
        F.fq(C.white, fr, g0 - 0.1, g1 + 0.1, y0 - 0.1, y1 + 0.1, -0.61); F.fq(F.GL, fr, g0, g1, y0, y1, -0.63);
        for (let k = 1; k < 3; k++) { const uu = g0 + (g1 - g0) * k / 3; F.fq(C.white, fr, uu - 0.04, uu + 0.04, y0, y1, -0.64); }
        for (let y = y0 + 1.1; y < y1 - 0.2; y += 1.1) F.fq(C.white, fr, g0, g1, y - 0.04, y + 0.04, -0.64);
        F.fq(LS, fr, g0 - 0.15, g1 + 0.15, y0 - 0.3, y0 - 0.1, -0.62);
        const u = (a + b) / 2;
        F.fq(C.white, fr, u - 0.95, u + 0.95, 0.45, 2.75, -0.62); F.fq(F.GL, fr, u - 0.8, u + 0.8, 0.5, 2.6, -0.63); F.fq(C.white, fr, u - 0.03, u + 0.03, 0.5, 2.6, -0.64);
        H.porch({ ...fr, P: (uu, y, d) => fr.P(uu, y, d - 0.6) }, u - 1.8, u + 1.8, 1.4, { yb: 0.15, h: 2.9, cols: 2, roof: 'hip', roofP: C.shingle, rail: false, steps: false, deckP: C.conc });
        G.walk(fr, u, 1.8, -2.0, 26);
        // a stone-capped brick planter by the walk
        F.fbox(STN, fr, u + 2.6, u + 4.8, 0, 0.6, -3.6, -2.4); F.fbox(LS, fr, u + 2.55, u + 4.85, 0.6, 0.68, -3.65, -2.35); G.fcol(fr, u + 2.6, u + 4.8, -3.6, -2.4, 0.68);
        G.shrub(...(() => { const q = fr.P(u + 3.7, 0, -3.0); return [q[0], q[2]]; })(), 0.6, 1.2, G.YEW);
        return false;
      },
    });
  },

  // ---------------------------------------------------------------- Wilson Place (611 W Green)
  wilson({ F, G, C, K, kit, H }) {
    const ctx = H.blk({
      id: 'w616176651', fd: [0, -1], n: 3, fh: 2.9, yb: 0.6, gh: 2.9, E: 9.7, wall: C.brickBr,
      win: { w: 1.25, h: 1.4, s: 0.9, bay: 3.2, frame: C.white, mull: true, sill: C.conc },
      base: { h: 0.6, p: C.concDk }, roof: { type: 'fascia', cope: C.dark, p: C.membDk },
      balc: { every: 3, off: 1, edges: 'long', p: C.conc, rail: C.dark, from: 1, w: 2.6, d: 1.3 },
      door: { style: 'plain' }, doorFrame: C.white,
    });
    if (!ctx) return;
    // brick piers and a low black rail along the Green Street walk
    const fr = ctx.front.fr, L = ctx.front.L;
    for (let u = 0.5; u <= L - 0.4; u += (L - 0.9) / 4) { const q = fr.P(u, 0, -4.2); F.boxr(C.brickBr, q[0], q[2], 0.5, 0.5, 0, 1.25); F.boxr(C.lsd, q[0], q[2], 0.6, 0.6, 1.25, 1.35); kit.collideCircle(...F.W(q[0], q[2]), 0.35, 1.35); }
    for (const [a, b] of [[0.5, L / 2 - 1.4], [L / 2 + 1.4, L - 0.4]]) { F.fbox(C.black, fr, a, b, 0.85, 0.9, -4.24, -4.16); F.fbox(C.black, fr, a, b, 0.15, 0.2, -4.24, -4.16); G.fcol(fr, a, b, -4.3, -4.1, 0.9); }
  },

  // ---------------------------------------------------------------- Greencrest Apartments (708 and 710 W Green)
  greencrest({ F, G, C, K, kit, H }) {
    for (const [id, sid, lap] of [['w904629404', K.sidSlate, K.lapSlate], ['w904629513', K.sidSlate2, K.lapSlate]]) {
      H.blk({
        id, fd: [0, 1], n: 3, fh: 3.0, yb: 0.7, gh: 3.0, E: 9.9, wall: sid, door: false,
        win: { w: 1.0, h: 1.5, s: 0.85, bay: 2.6, frame: C.white, rail: 0.5, sill: C.white },
        base: { h: 0.7, p: C.concDk }, bands: [{ y0: 3.62, y1: 3.8, p: C.white }, { y0: 6.62, y1: 6.8, p: C.white }],
        roof: { type: 'hip', pitch: 0.75, cap: 5, p: C.shingle, soffit: C.white, fascia: C.white },
        skip: (e, k, f, u, nb) => e.mz > 0.5 && Math.abs(u - e.L / 2) < 2.2,
        edge: (e, c) => {
          H.laps(e.fr, 0, e.L, 0.7, c.E - 0.2, lap, 0.32);
          for (const u of [0.1, e.L - 0.1]) F.fbox(C.white, e.fr, u - 0.1, u + 0.1, 0.7, c.E, -0.07, 0.02);
          if (e !== c.front) return false;
          // the white-trimmed front gable over the centre bay, dark recessed balconies, the gabled entry portico
          const fr = e.fr, L = e.L, u = L / 2, gw = 5.6, E = c.E, rise = 2.6;
          F.fpoly(sid, fr, [[u - gw / 2, E], [u + gw / 2, E], [u, E + rise]], -0.3);
          F.fbox(sid, fr, u - gw / 2, u + gw / 2, 0, E, -0.3, 0.02);
          for (const s of [-1, 1]) F.beam(C.white, fr.P(u + s * (gw / 2 + 0.25), E - 0.1, -0.45), fr.P(u, E + rise + 0.1, -0.45), 0.3, 0.16, fr.n);
          for (const s of [-1, 1]) F.quad(C.shingle, fr.P(u + s * (gw / 2 + 0.35), E - 0.12, -0.5), fr.P(u + s * (gw / 2 + 0.35), E - 0.12, 2.6), fr.P(u, E + rise + 0.12, 2.6), fr.P(u, E + rise + 0.12, -0.5), [fr.d[0] * s, 1, fr.d[2] * s]);
          G.fw({ ...fr, P: (uu, y, d) => fr.P(uu, y, d - 0.3) }, u, E + 0.5, E + 1.6, 0.9, { frame: C.white, mull: true });
          for (const y of [3.8, 6.8]) { F.fq(C.black, fr, u - 1.4, u + 1.4, y, y + 2.5, -0.31); G.fw({ ...fr, P: (uu, yy, d) => fr.P(uu, yy, d - 0.31) }, u, y + 0.1, y + 2.2, 1.6, { frame: C.white, mull: true, lite: true }); F.fbox(C.white, fr, u - 1.4, u + 1.4, y + 0.95, y + 1.02, -0.4, -0.3); for (let uu = u - 1.3; uu < u + 1.35; uu += 0.15) F.fbox(C.white, fr, uu - 0.02, uu + 0.02, y, y + 0.95, -0.37, -0.33); }
          F.fq(C.white, fr, u - 0.75, u + 0.75, 0.7, 3.0, -0.31); F.door(fr, u, -0.325, { w: 1.3, h: 2.2, y0: 0.7, leaf: 2.05, wood: true, flat: 0.4, frameP: C.white, pullP: C.alu });
          const hw = 1.6, y2 = 3.25;
          F.fbox(C.white, fr, u - hw, u + hw, y2 - 0.2, y2, -1.9, -0.3);
          for (const s of [-1, 1]) F.fbox(C.white, fr, u + s * (hw - 0.15) - 0.12, u + s * (hw - 0.15) + 0.12, 0.7, y2 - 0.2, -1.85, -1.6);
          F.fpoly(C.white, fr, [[u - hw, y2], [u + hw, y2], [u, y2 + 1.0]], -1.9);
          for (const s of [-1, 1]) F.quad(C.shingle, fr.P(u + s * (hw + 0.15), y2, -2.0), fr.P(u + s * (hw + 0.15), y2, -0.3), fr.P(u, y2 + 1.05, -0.3), fr.P(u, y2 + 1.05, -2.0), [fr.d[0] * s, 1, fr.d[2] * s]);
          F.fbox(C.conc, fr, u - hw, u + hw, 0, 0.7, -1.95, -0.3); F.steps(C.conc, fr, u - 1.2, u + 1.2, 0.7, 4, 0.3, -1.95);
          G.fcol(fr, u - hw, u + hw, -1.95, -0.3, 0.7);
          G.walk(fr, u, 2.4, -3.2, 26, C.paveDk);
          G.pad(C.pave, fr, u - 4.5, u + 4.5, -3.2, -6.0, 0.035);
          return false;
        },
      });
    }
  },

  // ---------------------------------------------------------------- 706 S Coler (historic Georgian walk-up)
  coler706({ F, G, C, K, kit, H }) {
    const LS = C.ls;
    H.blk({
      id: 'w387284211', fd: [-1, 0], n: 3, fh: 3.0, yb: 0.6, gh: 3.0, E: 10.0, wall: C.brickRd, door: false,
      win: { w: 0.85, h: 1.55, s: 0.85, bay: 3.4, frame: C.white, rail: 0.5, sill: LS, pair: true, lintel: LS },
      base: { h: 0.6, p: LS }, bands: [{ y0: 3.45, y1: 3.65, p: LS }], cornice: { h: 0.35, p: LS, out: 0.12 },
      roof: { type: 'flat', par: 0.5, cope: LS, p: C.membDk },
      skip: (e, k, f, u) => e.L < 5,
      edge: (e, c) => {
        if (e.L > 5 || Math.abs(e.fr.n[0] + 1) > 0.2) return false;
        // the recessed entry bay on Coler: limestone surround and a red door, stacked windows above
        const fr = e.fr, u = e.L / 2;
        F.fbox(LS, fr, u - 1.2, u + 1.2, 0, 3.2, -0.2, 0.02); F.fq(K.redTrim, fr, u - 0.6, u + 0.6, 0.6, 2.8, -0.21); F.fq(F.GL, fr, u - 0.45, u + 0.45, 2.2, 2.7, -0.22);
        F.fbox(LS, fr, u - 1.3, u + 1.3, 3.2, 3.5, -0.3, 0.02);
        for (const y of [4.3, 7.3]) { G.fw(fr, u, y, y + 1.5, 1.6, { frame: C.white, mull: true, rail: 0.5, sill: LS }); F.fq(LS, fr, u - 0.9, u + 0.9, y - 0.75, y - 0.2, -0.02); }
        F.steps(LS, fr, u - 1.1, u + 1.1, 0.6, 3, 0.3, -0.2); G.walk(fr, u, 1.8, -1.1, 20);
        for (const s of [-1, 1]) { const q = fr.P(u + s * 1.6, 0, -1.3); F.cyl(C.metal, 0.07, 0.09, 3.6, q[0], 0, q[2], 6); F.sphere(C.white, 0.3, q[0], 3.85, q[2], 8, 6); kit.collideCircle(...F.W(q[0], q[2]), 0.12, 3.6); }
        return false;
      },
      after: (c) => {
        // limestone spandrel panels under the triple windows on the Coler front
        for (const e of c.edges) if (Math.abs(e.fr.n[0] + 1) < 0.2 && e.L > 5) for (let k = 0; k < Math.max(1, Math.round((e.L - 2) / 3.4)); k++) { const b = (e.L - 2) / Math.max(1, Math.round((e.L - 2) / 3.4)), u = 1 + b * (k + 0.5); for (const y of [6.45, 9.45]) F.fq(LS, e.fr, u - 1.0, u + 1.0, y - 3.0 + 0.05, y - 3.0 + 0.45, -0.02); }
      },
    });
  },

  // ---------------------------------------------------------------- 801-803 S Coler (Tudor Revival apartments)
  coler801({ F, G, C, K, kit, H }) {
    H.blk({
      id: 'w897350505', fd: [1, 0], n: 3, fh: 3.0, yb: 0.9, gh: 3.0, E: 10.1, wall: C.brickBr, door: false,
      win: { w: 1.4, h: 1.5, s: 0.85, bay: 3.2, frame: C.white, mull: true, rail: 0.55, sill: C.lsd },
      base: { h: 0.9, p: C.lsd }, bands: [{ y0: 3.75, y1: 3.9, p: C.lsd }],
      roof: { type: 'hip', pitch: 0.95, cap: 5, p: K.slateT, soffit: K.timber, fascia: K.timber },
      skip: (e, k, f, u, nb) => e === undefined,
      edge: (e, c) => {
        if (e !== c.front) return false;
        const fr = e.fr, L = e.L, u = L / 2, E = c.E;
        // limestone Tudor-arch door surround with the wood door
        F.fbox(C.lsd, fr, u - 1.0, u + 1.0, 0.9, 3.4, -0.25, 0.02);
        F.fq(K.woodDk, fr, u - 0.55, u + 0.55, 0.9, 3.0, -0.26); F.door(fr, u, -0.27, { w: 1.1, h: 2.05, y0: 0.9, leaf: 2.0, wood: true, flat: 0.4, frameP: K.woodDk, pullP: F.P('stone', '#b08d4a') }); F.fpoly(K.woodDk, fr, [[u - 0.55, 3.0], [u + 0.55, 3.0], [u + 0.3, 3.2], [u, 3.25], [u - 0.3, 3.2]], -0.26);
        F.steps(C.lsd, fr, u - 1.0, u + 1.0, 0.9, 5, 0.3, -0.25); G.walk(fr, u, 1.6, -1.8, 22);
        // the half-timbered end bay on the south end: stucco panels with dark timbers on the top floor, a gable above
        for (const [a, b] of [[L - 4.6, L - 0.3]]) {
          F.fbox(C.brickBr, fr, a, b, 0, E, -0.6, 0.02);
          F.fq(K.halfW, fr, a + 0.1, b - 0.1, 6.95, E - 0.1, -0.61);
          for (let uu = a + 0.1; uu <= b - 0.05; uu += (b - a - 0.2) / 4) F.fq(K.timber, fr, uu - 0.08, uu + 0.08, 6.95, E - 0.1, -0.63);
          F.fq(K.timber, fr, a + 0.1, b - 0.1, 6.95, 7.1, -0.62); F.fq(K.timber, fr, a + 0.1, b - 0.1, E - 0.25, E - 0.1, -0.62);
          const m = (a + b) / 2, gw = b - a + 0.2, rise = gw * 0.55;
          F.fpoly(K.halfW, fr, [[a - 0.1, E], [b + 0.1, E], [m, E + rise]], -0.6);
          F.fq(K.timber, fr, m - 0.07, m + 0.07, E, E + rise - 0.2, -0.61);
          for (const s of [-1, 1]) F.beam(K.timber, fr.P(m + s * (gw / 2 + 0.2), E - 0.1, -0.7), fr.P(m, E + rise + 0.1, -0.7), 0.26, 0.12, fr.n);
          for (const s of [-1, 1]) F.quad(K.slateT, fr.P(m + s * (gw / 2 + 0.3), E - 0.12, -0.75), fr.P(m + s * (gw / 2 + 0.3), E - 0.12, 3.0), fr.P(m, E + rise + 0.12, 3.0), fr.P(m, E + rise + 0.12, -0.75), [fr.d[0] * s, 1, fr.d[2] * s]);
          G.fw({ ...fr, P: (uu, y, d) => fr.P(uu, y, d - 0.6) }, m, E + 0.4, E + 1.5, 1.2, { frame: C.white, mull: true });
        }
        // two half-timbered gabled dormers on the roof
        for (const du of [L * 0.22, L * 0.5]) F.dormer(fr, du, E + 0.3, 1.8, 1.4, 1.2, { wallP: K.halfW, roofP: K.slateT, trimP: K.timber, pitchBack: 0.95, yEave: E, rp: 1.0 });
        return false;
      },
    });
  },

  // ---------------------------------------------------------------- the brown brick walk-up on Elm (w1549475895)
  elmBrick({ F, G, C, K, kit, H }) {
    H.blk({
      id: 'w1549475895', fd: [0, 1], n: 3, fh: 2.9, yb: 0.9, gh: 2.9, E: 10.0, wall: K.brickBrown,
      win: { w: 1.3, h: 1.35, s: 0.95, bay: 3.2, frame: C.white, mull: true, sill: C.conc },
      base: { h: 0.9, p: C.concDk }, roof: { type: 'fascia', cope: C.bronze, p: C.membDk },
      door: { style: 'canopy' }, canopyP: C.bronze,
    });
  },

  // ---------------------------------------------------------------- 609 W Main apartments (buff brick, cedar stair)
  main609({ F, G, C, K, kit, H }) {
    H.blk({
      id: 'w651220165', fd: [-1, 0], n: 3, fh: 2.8, yb: 0.4, gh: 2.8, E: 9.4, wall: K.brickBuff, door: false,
      win: { w: 1.5, h: 1.3, s: 0.9, bay: 3.4, frame: C.alu, mull: true, sill: C.conc },
      base: { h: 0.4, p: C.concDk }, roof: { type: 'fascia', cope: C.white, p: C.membDk },
      skip: (e, k, f, u, nb) => e.L < 20 && (k === 0 || k === nb - 1) && nb > 2,
      edge: (e, c) => {
        // brick pilasters at the corners of each wing; the open cedar stair tower on the Coler (west) side
        for (const u of [0.35, e.L - 0.35]) F.fbox(K.brickBuff, e.fr, u - 0.35, u + 0.35, 0, c.E, -0.23, 0.02);   // 2 cm inside the coping's face
        if (Math.abs(e.fr.n[0] + 0.98) > 0.15 || e.L < 15) return false;
        const fr = e.fr, u = e.L / 2, a = u - 1.6, b = u + 1.6;
        for (let f = 1; f <= 3; f++) {
          const y = f === 3 ? c.E - 0.4 : f * 2.8 + 0.4;
          F.fbox(K.cedar, fr, a, b, y - 0.15, y, -3.0, -0.05);
          for (let s = 0; s < 8; s++) { const yy = y - 2.8 + (s + 1) * 0.35, uu = a + 0.2 + s * 0.35; F.fbox(K.cedar, fr, uu - 0.17, uu + 0.17, yy - 0.06, yy, -2.9, -1.6); }
          for (const d of [-2.92, -1.58]) F.beam(K.cedarDk, fr.P(a + 0.05, y - 2.8 + 0.1, d), fr.P(a + 2.85, y - 0.1, d), 0.06, 0.28, [0, 1, 0]);
          F.fbox(K.cedar, fr, a, b, y + 0.85, y + 1.0, -3.05, -2.95);
          for (let uu = a; uu <= b; uu += 0.16) F.fbox(K.cedar, fr, uu - 0.03, uu + 0.03, y, y + 0.9, -3.03, -2.97);
          if (f === 3) break;
        }
        for (const uu of [a, b]) for (const d of [-3.0, -1.5]) F.fbox(K.cedarDk, fr, uu - 0.09, uu + 0.09, 0, c.E + 0.6, d - 0.09, d + 0.09);
        F.fbox(C.white, fr, a - 0.3, b + 0.3, c.E + 0.6, c.E + 0.8, -3.3, 0.02);
        G.fcol(fr, a - 0.1, b + 0.1, -3.1, -0.05, c.E);
        G.walk(fr, u, 1.6, -3.1, 14);
        return false;
      },
    });
  },

  // ---------------------------------------------------------------- 202 N Coler (split-level duplex)
  duplex({ F, G, C, K, kit, H }) {
    H.blk({
      id: 'w651220162', fd: [-1, 0], n: 2, fh: 2.7, yb: 0.5, gh: 2.7, E: 5.9, wall: K.sidW, door: { style: 'gable' }, roofP: C.shingle,
      win: { w: 1.0, h: 1.3, s: 0.9, bay: 3.0, frame: C.white, rail: 0.5, shut: K.greenSh },
      base: { h: 0.5, p: C.concDk }, roof: { type: 'hip', pitch: 0.4, cap: 5, p: C.shingle, fascia: C.white, soffit: C.white },
      skip: (e, k, f, u, nb) => e.L > 25 && f === 0 && u < 6.5,
      edge: (e, c) => {
        H.laps(e.fr, 0, e.L, 0.5, c.E - 0.2, K.lapW);
        if (e.L < 25 || e !== c.front) return false;
        // the attached garage at the north end of the Coler front
        for (const u of [1.8, 4.6]) { F.fq(C.white, e.fr, u - 1.25, u + 1.25, 0.05, 2.3, -0.02); for (let y = 0.5; y < 2.2; y += 0.45) F.fq(C.alu, e.fr, u - 1.2, u + 1.2, y - 0.02, y + 0.02, -0.03); }
        G.pad(C.conc, e.fr, 0.4, 6.0, 0, -8, 0.04);
        return false;
      },
    });
  },

  // ---------------------------------------------------------------- 106 S Coler (modern, louvred stair)
  coler106({ F, G, C, K, kit, H }) {
    H.blk({
      id: 'w904629563', fd: [-1, 0], n: 3, fh: 3.0, yb: 0.3, gh: 3.1, E: 9.8, wall: K.panelW,
      win: { w: 1.5, h: 1.6, s: 0.75, bay: 3.2, frame: C.black, mull: true, t: 0.06 },
      accent: { every: 3, off: 1, p: C.panC, y0: 0.3, top: 0.2 },
      roof: { type: 'flat', par: 0.6, cope: C.metal, p: C.membDk },
      door: { style: 'canopy' }, canopyP: C.panC,
      edge: (e, c) => {
        if (e !== c.front) return false;
        // the aluminium louvre screen on the stair
        const fr = e.fr, a = Math.max(0.6, c.door ? c.door.u - 4.6 : 1.0), b = a + 2.6;
        F.fq(C.panC, fr, a, b, 0.3, c.E - 0.3, -0.01);
        for (let u = a + 0.1; u < b; u += 0.2) F.fbox(K.louvre, fr, u - 0.03, u + 0.03, 0.6, c.E - 0.1, -0.35, -0.05);
        return false;
      },
    });
  },

  // ---------------------------------------------------------------- townhouse rows north of University
  townhouses({ F, G, C, K, kit, H }) {
    const rows = [
      ['w1312435594', K.sidSage, C.brickRd, false, [1, 0]],
      ['w1312435599', K.sidRed, C.brickBr, true, [0.7, -0.7]],
      ['w1312435607', K.sidBlue, C.brickRd, false, [-0.7, 0.7]],
      ['w1312435600', K.sidTan, C.brickBr, true, null],
    ];
    for (const [id, sid, brick, balc, fd] of rows) {
      const fp = kit.footprint(id); if (!fp) continue;
      let doors = [];
      H.blk({
        id, fd, n: 3, fh: 2.9, yb: 0.45, gh: 2.9, E: 9.4, wall: brick, upper: { y: 1.3, p: sid }, door: false,
        win: { w: 0.95, h: 1.45, s: 0.85, bay: 3.0, frame: C.white, rail: 0.5, sill: C.white },
        bands: [{ y0: 1.25, y1: 1.4, p: C.white }, { y0: 6.45, y1: 6.6, p: C.white }],
        base: { h: 0.45, p: C.concDk },
        roof: { type: 'hip', pitch: 0.38, cap: 4, p: C.shingle, soffit: C.white, fascia: C.white },
        balc: balc ? { every: 2, off: 0, edges: 'fn', fn: (e, c) => e === c.front, p: C.white, rail: C.white, from: 1, w: 2.2, d: 1.1 } : null,
        skip: (e, k, f, u) => f === 0 && doors.some(d => d.e === e && Math.abs(d.u - u) < 1.4),
        edge: (e, c) => {
          // board-and-batten on the top floor, white corner boards; the unit doors in pairs under shared gables
          for (let u = 0.4; u < e.L - 0.2; u += 0.45) F.fq(C.white, e.fr, u - 0.025, u + 0.025, 6.6, c.E - 0.1, -0.012);
          for (const u of [0.1, e.L - 0.1]) F.fbox(C.white, e.fr, u - 0.1, u + 0.1, 1.3, c.E, -0.07, 0.02);
          if (e === c.front && doors.length === 0) {
            const nu = Math.max(2, Math.round(e.L / 6.2)), uw = e.L / nu;
            for (let k = 0; k < nu; k++) doors.push({ e, u: k * uw + (k % 2 ? uw - 1.1 : 1.1) });
          }
          return false;
        },
        after: (c) => {
          const fe = c.front, fr = fe.fr;
          for (const d of doors) { H.door(fr, d.u, 0.45, { w: 0.95, h: 2.15, p: C.black, frame: C.white }); F.steps(C.conc, fr, d.u - 0.6, d.u + 0.6, 0.45, 2, 0.3, 0); }
          for (let k = 0; k + 1 < doors.length; k += 2) {
            const u = (doors[k].u + doors[k + 1].u) / 2, hw = Math.abs(doors[k + 1].u - doors[k].u) / 2 + 0.9, y2 = 3.0;
            F.fbox(C.white, fr, u - hw, u + hw, y2 - 0.2, y2, -1.3, 0);
            for (const s of [-1, 1]) F.fbox(C.white, fr, u + s * (hw - 0.12) - 0.1, u + s * (hw - 0.12) + 0.1, 0, y2 - 0.2, -1.25, -1.05);
            F.fpoly(C.white, fr, [[u - hw, y2], [u + hw, y2], [u, y2 + 0.9]], -1.3);
            for (const s of [-1, 1]) F.sheet(C.shingle, fr.P(u + s * (hw + 0.15), y2, -1.4), fr.P(u + s * (hw + 0.15), y2, 0), fr.P(u, y2 + 0.95, 0), fr.P(u, y2 + 0.95, -1.4), [fr.d[0] * s, 1, fr.d[2] * s]);
            for (const s of [-1, 1]) { const q = fr.P(u + s * (hw - 0.12), 0, -1.15); kit.collideCircle(...F.W(q[0], q[2]), 0.15, 3); }
            G.walk(fr, u, 1.6, -0.6, 14);
          }
          // the little gable vents on the roof over the middle
          for (const t of [0.35, 0.65]) { const u = fe.L * t; F.fbox(sid, fr, u - 1.0, u + 1.0, c.E, c.E + 0.7, 0.8, 1.6); F.fpoly(sid, fr, [[u - 1.0, c.E + 0.7], [u + 1.0, c.E + 0.7], [u, c.E + 1.2]], 0.8); F.fq(C.white, fr, u - 0.5, u + 0.5, c.E + 0.2, c.E + 0.55, 0.78); }
        },
      });
    }
  },

  // ---------------------------------------------------------------- Beta Sigma Psi (706 W Ohio)
  bsp({ F, G, C, K, kit, H }) {
    if (!kit.footprint('w387284213')) return;
    const BR = K.brickTanOr, LS = C.ls, yb = 0.9;
    G.block({
      id: 'w387284213', ringW: [[910.8, 365.3], [937.4, 365.2], [937.4, 377.3], [910.8, 377.4]], phi: 0,
      n: 3, fh: 3.0, yb, gh: 3.2, E: 10.6, wall: BR, door: false,
      win: { w: 1.0, h: 1.55, s: 0.85, bay: 3.0, frame: C.white, rail: 0.5, sill: LS },
      base: { h: yb, p: LS }, bands: [{ y0: 4.0, y1: 4.15, p: LS }], cornice: { h: 0.4, p: LS, out: 0.35 },
      roof: { type: 'hip', pitch: 0.32, cap: 6, p: C.slate, soffit: LS, fascia: LS },
      skip: (e, k, f, u) => f === 0,
      edge: (e, c) => {
        // round-arched ground floor windows on every side
        const L = e.L, nb = Math.max(1, Math.round((L - 2) / 3.0)), b = (L - 2) / nb;
        for (let k = 0; k < nb; k++) {
          const u = 1 + b * (k + 0.5);
          if (Math.abs(e.fr.n[2] - 1) < 0.1 && u > 6.4 && u < 23.8) continue;
          F.fq(C.white, e.fr, u - 0.55, u + 0.55, yb + 0.6, yb + 2.2, -0.01); F.fq(F.GL, e.fr, u - 0.45, u + 0.45, yb + 0.65, yb + 2.2, -0.02);
          F.fpoly(F.GL, e.fr, Array.from({ length: 9 }, (_, i) => [u + Math.cos(i / 8 * Math.PI) * 0.45, yb + 2.2 + Math.sin(i / 8 * Math.PI) * 0.45]), -0.02);
          F.archBand(LS, e.fr, u, yb + 2.2, 0.45, 0.62, 0.05, 8);
          F.fq(LS, e.fr, u - 0.65, u + 0.65, yb + 0.48, yb + 0.6, -0.03);
        }
        return false;
      },
    });
    // the loggia: three round arches on brick piers, a low hip roof, the letters over the middle arch
    F.site(0, 0, 0);
    const lx0 = 917.4, lx1 = 934.5, lz0 = 377.35, lz1 = 382.7, lh = yb + 3.4;
    F.box(LS, lx0, lx1, 0, yb, lz0, lz1);
    const front = F.frame(lx0, lz1, 0, 1), W = lx1 - lx0;
    const holes = [0.2, 0.5, 0.8].map(t => ({ u: W * t, w: 2.6, y0: yb, y1: yb + 2.1, arch: true, noGlass: true, rev: BR }));
    F.wall(BR, front, 0, W, yb, lh, holes, 0.45);
    for (const h of holes) F.archBand(LS, front, h.u, h.y1, 1.3, 1.5, 0.06, 10);
    for (const [px, nx] of [[lx0, -1], [lx1, 1]]) { const fr = F.frame(px, nx < 0 ? lz0 : lz1, nx, 0); F.wall(BR, fr, 0, lz1 - lz0, yb, lh, [{ u: (lz1 - lz0) / 2, w: 2.0, y0: yb, y1: yb + 1.9, arch: true, noGlass: true, rev: BR }], 0.45); }
    F.box(C.shadow, lx0 + 0.45, lx1 - 0.45, yb + 0.01, lh - 0.1, lz0 + 0.01, lz0 + 0.05);
    F.box(LS, lx0 + 0.45, lx1 - 0.45, lh - 0.12, lh, lz0, lz1 - 0.45);
    F.box(LS, lx0 - 0.15, lx1 + 0.15, lh, lh + 0.3, lz0, lz1 + 0.15);
    F.roof(C.slate, lx0, lx1, lz0, lz1, lh + 0.3, { pitch: 0.32, ov: 0.35, type: 'hip', soffit: LS });
    { const fr = F.frame(925.95 - 1.5, 377.35, 0, 1); F.door(fr, 1.5, -0.02, { w: 2.0, h: 2.4, y0: yb, leaf: 2.05, wood: true, flat: 0.4, frameP: C.door, pullP: F.P('stone', '#b08d4a') }); }
    G.greek(LS, front, 'BSY', W / 2, lh - 0.95, 0.55, 0.75, -0.03, 0.16);
    // the brick-walled terrace in front, the stair down the middle, the walk to Ohio
    const tz = 386.4;
    for (const [a, b] of [[909.6, 924.0], [927.9, 938.6]]) { F.box(BR, a, b, 0, yb + 0.25, tz - 0.35, tz); F.box(LS, a - 0.05, b + 0.05, yb + 0.25, yb + 0.35, tz - 0.4, tz + 0.05); kit.collideBox((a + b) / 2, tz - 0.17, b - a, 0.4, 0, yb + 0.35); }
    for (const [x0, x1] of [[909.6, 917.4], [934.5, 938.6]]) { F.hpave(C.pave, x0, x1, 377.4, tz - 0.35, yb); F.box(BR, x0, x1, 0, yb, 377.4, tz - 0.35); kit.collideBox((x0 + x1) / 2, (377.4 + tz - 0.35) / 2, x1 - x0, tz - 0.35 - 377.4, 0, yb); }
    { const fr = F.frame(924.0, lz1, 0, 1); F.box(LS, 924.0, 927.9, 0, yb, lz1, tz); F.steps(LS, fr, 0.2, 3.7, yb, 5, 0.3, -(tz - lz1)); G.walk(fr, 1.95, 2.2, -(tz - lz1) - 1.5, 20); }
    for (const x of [912.5, 935.5]) G.shrub(x, 387.6, 1.1, 1.6, G.YEW);
    G.hedge(F.frame(909.6, 387.3, 0, 1), 0, 14, [], { dep: -0.2, h: 0.9 });
    G.hedge(F.frame(928.0, 387.3, 0, 1), 0, 10.5, [], { dep: -0.2, h: 0.9 });
    // the flagpole by the loggia
    F.cyl(C.white, 0.04, 0.05, 7.5, 920.0, yb, 383.6, 6);
  },

  // ---------------------------------------------------------------- Delta Kappa Epsilon (713 W Ohio)
  dke({ F, G, C, K, kit, H }) {
    if (!kit.footprint('w387284212')) return;
    const ST = K.ashlar, LS = C.ls, SL = K.slateT, E = 6.4, yb = 0.7;
    const wo = { frame: C.dark, mull: true, rail: 0.4, sill: LS, lintel: LS, lh: 0.2 };
    const rows = [{ y0: 1.5, y1: 3.0, w: 1.3 }, { y0: 4.2, y1: 5.6, w: 1.2 }];
    const m = H.mass({
      x0: 831.3, x1: 857.6, z0: 423.1, z1: 434.4, E, yb, wall: ST, base: LS, rows, winO: wo, bay: 3.4, attic: true, atticW: 1.0,
      roof: { type: 'gable', axis: 'x', pitch: 1.05, ov: 0.32, p: SL, soffit: LS, gableP: ST },
      sides: { n: { gaps: [[8.5, 15.5]], us: [15.0, 17.4, 25.4], fn: (fr, L) => {
        // the white door in a Tudor-arch stone surround
        const u = 12.0;
        F.fbox(LS, fr, u - 1.05, u + 1.05, yb, 3.4, -0.18, 0.02); F.fq(C.white, fr, u - 0.55, u + 0.55, yb, 2.9, -0.19); F.fq(F.GL, fr, u - 0.35, u + 0.35, 2.2, 2.75, -0.2);
        F.steps(LS, fr, u - 1.1, u + 1.1, yb, 4, 0.3, -0.18); G.walk(fr, u, 1.6, -1.4, 26);
        G.hedge(fr, 0.6, L - 0.6, [[u - 2.0, u + 2.0]], { t: G.BOXW, h: 0.9 });
      } } },
    });
    // the cross gables on the Ohio front: stone gable walls rising through the eave with stone copings
    const fr = m.sides.n.fr;
    for (const [u, gw, d] of [[3.2, 4.6, 0.3], [21.6, 5.6, 0.3]]) {
      const rise = gw / 2 * 1.3;
      F.fbox(ST, fr, u - gw / 2, u + gw / 2, 0, E, -d, 0.02);
      F.fpoly(ST, fr, [[u - gw / 2, E], [u + gw / 2, E], [u, E + rise]], -d);
      for (const s of [-1, 1]) F.beam(LS, fr.P(u + s * (gw / 2 + 0.1), E - 0.1, -d - 0.05), fr.P(u, E + rise + 0.2, -d - 0.05), 0.35, 0.3, fr.n);
      for (const s of [-1, 1]) F.quad(SL, fr.P(u + s * (gw / 2), E - 0.05, -d + 0.05), fr.P(u + s * (gw / 2), E - 0.05, 3.5), fr.P(u, E + rise, 3.5), fr.P(u, E + rise, -d + 0.05), [fr.d[0] * s, 1, fr.d[2] * s]);
      G.fw({ ...fr, P: (uu, y, dd) => fr.P(uu, y, dd - d) }, u, E + 0.4, E + 1.9, 1.0, wo);
      for (const [y0, y1] of [[1.5, 3.0], [4.2, 5.6]]) G.fw({ ...fr, P: (uu, y, dd) => fr.P(uu, y, dd - d) }, u, y0, y1, 1.9, wo);
    }
    // the two-storey stone bay with its own gable (x 847.9..851.9)
    { const g = F.frame(847.9, 421.8, 0, -1); void g; F.site(0, 0, 0);
      F.box(ST, 847.9, 851.9, 0, E + 0.3, 421.8, 423.2); F.box(LS, 847.8, 852.0, E + 0.3, E + 0.5, 421.7, 423.2);
      const bf = F.frame(851.9, 421.8, 0, -1);
      for (const [y0, y1] of [[1.4, 3.1], [4.1, 5.8]]) { G.fw(bf, 2.0, y0, y1, 2.8, { frame: C.dark, mull: true, rail: 0.35, sill: LS }); for (const du of [-0.7, 0.7]) F.fq(C.dark, bf, 2.0 + du - 0.03, 2.0 + du + 0.03, y0, y1, -0.04); }
      F.roof(SL, 847.9, 851.9, 421.8, 423.6, E + 0.5, { pitch: 1.1, ov: 0.2, type: 'gable', axis: 'z', gableP: ST, soffit: LS }); }
    F.dormer(fr, 15.8, E + 0.5, 1.6, 1.3, 1.0, { wallP: ST, roofP: SL, trimP: LS, pitchBack: 1.05, yEave: E, rp: 1.1 });
    for (const [x, z] of [[835.5, 434.0], [853.5, 434.0]]) F.chimney(ST, LS, x, z, 1.2, 0.8, E - 1, E + 7.6);
    G.tree(828, 418, 12, 'oak'); G.tree(861, 417, 11, 'maple');
  },

  // ---------------------------------------------------------------- the Reed-Sutton House (1207 S Busey)
  reedSutton({ F, G, C, K, kit, H }) {
    if (!kit.footprint('w406509774')) return;
    const ST = K.buffStone, SL = C.slateDk, wo = { frame: C.white, mull: true, rail: 0.5, sill: C.lsd };
    const m = H.mass({
      x0: 790.8, x1: 799.9, z0: 569.5, z1: 583.9, E: 4.4, yb: 0.45, wall: ST, base: ST, rows: [{ y0: 1.2, y1: 2.8, w: 1.0, pair: true }], winO: wo, bay: 3.6,
      roof: { type: 'gable', axis: 'z', pitch: 1.05, ov: 0.3, p: SL, soffit: C.white, gableP: ST }, attic: true,
      sides: { e: { gaps: [[6.0, 8.6]], us: [3.0, 11.4], fn: (fr, L) => {
        H.door(fr, 7.3, 0.45, { w: 1.0, h: 2.2, p: C.white, frame: C.white });
        F.fpoly(C.white, fr, [[6.4, 2.75], [8.2, 2.75], [7.3, 3.25]], -0.12); for (const s of [-1, 1]) F.fbox(C.white, fr, 7.3 + s * 0.8 - 0.09, 7.3 + s * 0.8 + 0.09, 0.45, 2.75, -0.12, 0.02);
        F.steps(C.conc, fr, 6.5, 8.1, 0.45, 2, 0.3, 0); G.walk(fr, 7.3, 1.2, -0.6, 22);
        for (const u of [3.4, 11.0]) F.dormer(fr, u, 4.6, 1.6, 1.25, 0.9, { wallP: ST, roofP: SL, trimP: C.white, pitchBack: 1.05, yEave: 4.4, rp: 1.1 });
        G.hedge(fr, 0.8, L - 0.8, [[5.6, 9.0]], { t: G.BOXW, h: 0.7 });
      } } },
    });
    void m;
    // the south wing with the arched window, the garage wing to the north with white doors
    H.mass({ x0: 792.9, x1: 799.1, z0: 583.9, z1: 586.7, E: 3.6, yb: 0.45, wall: ST, base: ST, winO: wo,
      roof: { type: 'gable', axis: 'x', pitch: 0.9, ov: 0.3, p: SL, soffit: C.white, gableP: ST }, sides: { n: { hidden: true }, e: { noWin: true, noAttic: true, fn: (fr, L) => {
        F.fq(C.white, fr, L / 2 - 0.65, L / 2 + 0.65, 1.0, 2.4, -0.01); F.fq(F.GL, fr, L / 2 - 0.55, L / 2 + 0.55, 1.05, 2.4, -0.02);
        F.fpoly(F.GL, fr, Array.from({ length: 9 }, (_, i) => [L / 2 + Math.cos(i / 8 * Math.PI) * 0.55, 2.4 + Math.sin(i / 8 * Math.PI) * 0.55]), -0.02); F.archBand(C.white, fr, L / 2, 2.4, 0.55, 0.68, 0.04, 8);
      } } } });
    H.mass({ x0: 790.4, x1: 799.1, z0: 564.9, z1: 569.5, E: 2.9, yb: 0.1, wall: ST, base: ST, winO: wo, rows: [{ y0: 1.1, y1: 2.2, w: 0.9 }],
      roof: { type: 'gable', axis: 'x', pitch: 0.8, ov: 0.3, p: SL, soffit: C.white, gableP: ST }, attic: false, sides: { s: { hidden: true }, e: { noWin: true, fn: (fr, L) => {
        F.fq(C.white, fr, 0.5, L - 0.5, 0.05, 2.3, -0.02); for (let y = 0.5; y < 2.2; y += 0.45) F.fq(C.alu, fr, 0.55, L - 0.55, y - 0.02, y + 0.02, -0.03);
        for (const u of [1.3, 2.3, 3.3]) F.fq(F.GL, fr, u - 0.35, u + 0.35, 1.75, 2.1, -0.035);
        G.pad(C.conc, fr, 0.2, L - 0.2, 0, -14, 0.04);
      } } } });
    F.chimney(ST, C.lsd, 791.3, 576.5, 1.1, 0.8, 3.5, 9.4);
  },

  // ---------------------------------------------------------------- the Smith-Russell House (801 W Indiana, 1920)
  smithRussell({ F, G, C, K, kit, H }) {
    if (!kit.footprint('w406509778')) return;
    const BR = K.brickBung, SD = K.sidCream, wo = { frame: C.white, mull: true, rail: 0.5, sill: C.lsd };
    const main = H.mass({
      x0: 789.9, x1: 797.3, z0: 522.8, z1: 533.3, E: 5.7, yb: 0.5, wall: BR, upper: { y: 3.1, p: SD }, laps: K.lapCream, base: BR, frieze: C.white,
      rows: [{ y0: 1.3, y1: 2.7, w: 1.0, pair: true }, { y0: 3.9, y1: 5.2, w: 0.9, pair: true }], winO: wo, bay: 3.4, atticW: 1.2,
      band: { p: C.white, y0: 3.0, y1: 3.15 },
      roof: { type: 'gable', axis: 'x', pitch: 0.75, ov: 0.8, p: C.shingle, soffit: C.white, barge: C.white },
      sides: { n: { gaps: [[3.0, 4.8]], fn: (fr, L) => {
        // the Indiana Avenue door under a bracketed hood
        H.door(fr, 3.9, 0.5, { w: 0.95, h: 2.15, p: C.door, frame: C.white });
        F.fbox(C.shingle, fr, 3.0, 4.8, 2.95, 3.05, -1.0, 0.02); for (const s of [-1, 1]) F.beam(C.white, fr.P(3.9 + s * 0.8, 2.4, -0.02), fr.P(3.9 + s * 0.8, 2.92, -0.9), 0.1, 0.1);
        F.steps(C.conc, fr, 3.2, 4.6, 0.5, 3, 0.3, 0); G.walk(fr, 3.9, 1.2, -0.9, 24);
      } } },
    });
    // Craftsman brackets under the deep eaves on the Busey gable
    { const fr = main.sides.e.fr; for (const u of [0.2, 3.7, 7.2]) F.beam(C.white, fr.P(u, 5.0, -0.02), fr.P(u, 5.55, -0.75), 0.12, 0.14); }
    // the enclosed brick porch toward Busey, the garage wing south with its cream door
    H.mass({ x0: 797.3, x1: 801.9, z0: 524.7, z1: 533.3, E: 3.1, yb: 0.5, wall: BR, base: BR, frieze: C.white, winO: wo,
      rows: [{ y0: 1.2, y1: 2.6, w: 1.1, pair: true }], bay: 2.6, roof: { type: 'hip', pitch: 0.35, ov: 0.45, p: C.shingle, soffit: C.white }, sides: { w: { hidden: true } } });
    H.mass({ x0: 789.9, x1: 797.3, z0: 533.3, z1: 541.7, E: 3.0, yb: 0.1, wall: BR, base: BR, frieze: C.white, winO: wo, rows: [{ y0: 1.1, y1: 2.3, w: 0.9 }],
      roof: { type: 'hip', pitch: 0.45, ov: 0.45, p: C.shingle, soffit: C.white }, sides: { n: { hidden: true }, e: { noWin: true, fn: (fr, L) => {
        F.fq(C.white, fr, 1.0, L - 1.0, 0.05, 2.35, -0.015); F.fq(K.sidCream, fr, 1.1, L - 1.1, 0.05, 2.25, -0.025); for (let y = 0.55; y < 2.2; y += 0.45) F.fq(K.lapCream, fr, 1.15, L - 1.15, y - 0.02, y + 0.02, -0.03);
        G.pad(C.conc, fr, 0.8, L - 0.8, 0, -15, 0.04);
      } } } });
    F.chimney(BR, C.lsd, 790.3, 528.0, 1.0, 0.7, 4.0, 8.8);
    for (const [x, z] of [[803.8, 521.6], [803.8, 536.6], [788.2, 520.2]]) G.shrub(x, z, 1.8, 2.4, [0.75, 0.95, 0.8]);
  },

  // ---------------------------------------------------------------- Glenn Poor's TV Service (609 W Springfield)
  glennPoor({ F, G, C, K, kit, H }) {
    G.block({
      id: 'w620401479', n: 1, fh: 3.6, yb: 0.12, gh: 3.6, E: 3.9, wall: K.block, door: false, shopsOn: false, grounds: false,
      win: { w: 1.4, h: 1.1, s: 1.1, bay: 3.6, frame: K.stripe },
      roof: { type: 'flat', par: 0.35, cope: K.block, p: C.membDk },
      edge: (e, c) => {
        const fr = e.fr, L = e.L;
        F.fq(K.stripe, fr, 0, L, 2.35, 2.55, -0.01); F.fq(K.stripe, fr, 0, L, 2.75, 2.9, -0.01);
        if (L < 30) return false;
        // the street front: display windows and the service door under a wood-shake mansard canopy on thin posts
        const du = 17.7;
        for (const [a, b] of [[1.5, 6.5], [8.0, 13.5], [20.0, 25.0], [27.0, 33.5]]) { F.fq(K.stripe, fr, a - 0.1, b + 0.1, 0.5, 2.3, -0.015); F.fq(F.GL, fr, a, b, 0.6, 2.2, -0.03); for (let u = a + 1.5; u < b - 0.3; u += 1.5) F.fq(K.stripe, fr, u - 0.04, u + 0.04, 0.6, 2.2, -0.035); }
        H.door(fr, du, 0.12, { w: 1.0, h: 2.15, p: C.black, frame: K.stripe });
        F.fq(C.white, fr, du - 0.4, du + 0.4, 1.35, 1.7, -0.05); F.letters(C.black, fr, 'SERVICE', du, 1.53, 0.1, 0.1, -0.06, 0.15); F.letters(C.black, fr, 'DEPT', du, 1.39, 0.1, 0.1, -0.06, 0.15);
        const yT = 3.75, yB = 2.85, dA = 2.6;
        F.quad(C.shake, fr.P(-0.2, yB, -dA), fr.P(L + 0.2, yB, -dA), fr.P(L + 0.2, yT, -0.05), fr.P(-0.2, yT, -0.05), [fr.n[0], 0.5, fr.n[2]]);
        F.hq(K.block, fr, -0.2, L + 0.2, yB - 0.01, -dA, 0, -1);
        F.fq(K.stripe, fr, -0.2, L + 0.2, yB - 0.12, yB, -dA - 0.01);
        for (const s of [-1, 1]) { const uu = s < 0 ? -0.2 : L + 0.2; F.tri(C.shake, fr.P(uu, yB, -dA), fr.P(uu, yT, -0.05), fr.P(uu, yB, -0.05), [fr.d[0] * s, 0, fr.d[2] * s]); }
        for (let u = 1.0; u < L; u += (L - 2) / 6) { if (Math.abs(u - du) < 1.3) continue; const q = fr.P(u, 0, -dA + 0.15); F.cyl(K.rust, 0.04, 0.04, yB, q[0], 0, q[2], 6); kit.collideCircle(...F.W(q[0], q[2]), 0.1, yB); }
        G.pad(C.conc, fr, -0.2, L + 0.2, 0, -dA, 0.045);
        F.letters(C.white, fr, "GLENN POOR'S TV SERVICE", L / 2, 3.15, 0.36, 0.38, -dA - 0.08, 0.15);
        F.fq(K.stripe, fr, L / 2 - 4.8, L / 2 + 4.8, 3.03, 3.62, -dA - 0.06);
        return true;
      },
      after: (c) => {
        // the satellite dish on the roof
        const q = c.ring[Math.floor(c.ring.length / 2)], m = [(q[0] * 0.3), (q[1] * 0.3)];
        F.cyl(C.metal, 0.05, 0.05, 1.0, m[0], c.E, m[1], 6);
        const dish = new F.THREE.SphereGeometry(0.7, 10, 4, 0, Math.PI * 2, 0, 0.9); dish.rotateX(-1.0); dish.translate(m[0], c.E + 1.1, m[1]); F.geo(C.white, dish);
      },
    });
  },

  // ---------------------------------------------------------------- Zarbuck Chiropractic Clinic (711 W Springfield)
  zarbuck({ F, G, C, K, kit, H }) {
    if (!kit.footprint('w620401486')) return;
    const nameE = (e) => e.fr.n[2] < -0.9 && e.L > 7 && e.L < 7.6, doorE = (e) => e.fr.n[0] < -0.9 && e.L < 5;
    G.block({
      id: 'w620401486', n: 1, fh: 3.2, yb: 0.2, gh: 3.2, E: 3.5, wall: K.brickZar, door: false, grounds: true,
      win: { w: 1.1, h: 1.4, s: 0.9, bay: 3.0, frame: C.white, mull: true, sill: C.conc },
      base: { h: 0.2, p: C.concDk },
      roof: { type: 'fascia', cope: C.white, p: C.membDk },
      skip: (e) => nameE(e) || doorE(e),
      edge: (e) => {
        if (nameE(e)) {
          // the name lettered on the brick of the west front
          F.letters(C.dark, e.fr, 'ZARBUCK', e.L / 2, 2.3, 0.32, 0.34, -0.02, 0.14);
          F.letters(C.dark, e.fr, 'CHIROPRACTIC', e.L / 2, 1.8, 0.28, 0.3, -0.02, 0.13);
          F.letters(C.dark, e.fr, 'CLINIC', e.L / 2, 1.35, 0.28, 0.3, -0.02, 0.13);
        }
        if (doorE(e)) {
          // the entry, facing the walk on the west side of the front room
          H.door(e.fr, e.L / 2, 0.2, { w: 0.95, h: 2.15, p: C.door, frame: C.white });
          F.fbox(C.white, e.fr, e.L / 2 - 0.9, e.L / 2 + 0.9, 2.6, 2.75, -0.9, 0.02);
          G.pad(C.conc, e.fr, 0.2, e.L - 0.2, 0, -1.6, 0.04);
        }
        return false;
      },
    });
    F.site(0, 0, 0);
    G.walk(F.frame(831.8, -589.7, 0, -1), 0.9, 1.4, 0, 16);
    H.fence([840.8, -588.6], [846.4, -588.6], 1.1); H.fence([846.4, -588.6], [846.4, -578.0], 1.1);
  },

  // ---------------------------------------------------------------- Dutch Bros. Coffee (809 W Green)
  dutchBros({ F, G, C, K, kit, H }) {
    if (!kit.footprint('w1575687680')) return;
    const CH = K.charcoal, GR = K.greyLt, BP = K.brickPier, WS = K.woodSoffit;
    // the charcoal box with the walk-up front, the taller light grey block at the east end
    const box = H.mass({ x0: 689.8, x1: 708.0, z0: -345.7, z1: -333.8, E: 5.1, yb: 0.12, wall: CH, base: C.concDk, winO: { frame: C.black },
      rows: [{ y0: 1.1, y1: 2.3, w: 1.6 }], bay: 4.5, sides: { e: { hidden: true }, n: { noWin: true, fn: (fr, L) => {
        // u runs west from the east end: the canopy and its brick piers over the walk-up windows at the door
        const ud = 708.0 - 701.0, a = ud - 6.0, b = ud + 6.0;
        for (const [ua, ub] of [[a + 0.6, ud - 1.4], [ud + 1.4, b - 0.6]]) { F.fq(C.black, fr, ua - 0.08, ub + 0.08, 0.8, 2.6, -0.01); F.fq(F.GL, fr, ua, ub, 0.88, 2.52, -0.02); for (let u = ua + 1.4; u < ub - 0.3; u += 1.4) F.fq(C.black, fr, u - 0.04, u + 0.04, 0.88, 2.52, -0.025); }
        F.fq(C.black, fr, ud - 1.0, ud + 1.0, 0.95, 2.4, -0.01); F.fq(F.GL, fr, ud - 0.9, ud + 0.9, 1.0, 2.3, -0.02); F.fbox(CH, fr, ud - 1.1, ud + 1.1, 0.95, 1.0, -0.35, 0.02);
        for (const u of [a, ud - 1.25, ud + 1.25, b]) { F.fbox(BP, fr, u - 0.35, u + 0.35, 0, 3.3, -2.2, -1.5); kit.collideCircle(...F.W(...(() => { const q = fr.P(u, 0, -1.85); return [q[0], q[2]]; })()), 0.45, 3.3); }
        F.fbox(CH, fr, a - 0.5, b + 0.5, 3.3, 3.75, -2.4, 0.02);
        F.hq(WS, fr, a - 0.5, b + 0.5, 3.29, -2.4, 0, -1);
        // the sign band with the name, a menu board by the window
        F.fbox(GR, fr, ud - 3.6, ud + 3.6, 4.2, 4.95, -0.06, 0.02);
        F.letters(K.blueSign, fr, 'DUTCH BROS', ud, 4.36, 0.42, 0.48, -0.07, 0.17);
        F.fq(K.blueSign, fr, b - 2.0, b - 1.2, 0.9, 2.3, -0.03);
        G.pad(C.conc, fr, -0.5, L + 0.5, 0, -6.5, 0.04);
      } } } });
    void box;
    H.mass({ x0: 708.0, x1: 712.5, z0: -345.7, z1: -333.8, E: 6.0, yb: 0.12, wall: GR, base: BP, winO: { frame: C.black },
      sides: { w: { hidden: true }, n: { fn: (fr, L) => { F.fbox(BP, fr, 0, L, 0, 1.0, -0.06, 0.02); H.door(fr, L / 2, 0.12, { w: 0.95, h: 2.15, p: K.charcoal, frame: C.black, glass: false }); } },
        e: { fn: (fr, L) => { F.fbox(BP, fr, 0, L, 0, 1.0, -0.06, 0.02); G.fw(fr, L * 0.3, 1.2, 2.2, 1.4, { frame: C.black }); F.fbox(CH, fr, L * 0.3 - 1.2, L * 0.3 + 1.2, 2.6, 2.75, -1.2, 0.02); } },
        s: { fn: (fr, L) => F.fbox(BP, fr, 0, L, 0, 1.0, -0.06, 0.02) } } });
    // roof plant and parapet caps
    F.site(0, 0, 0);
    F.flatPoly(C.membDk, F.rr(689.8, 708.0, -345.7, -333.8), 5.08); F.flatPoly(C.membDk, F.rr(708.0, 712.5, -345.7, -333.8), 5.98);
    F.box(C.metal, 696.0, 698.4, 5.1, 5.25, -341.5, -338.0); F.box(C.alu, 696.3, 698.1, 5.25, 6.0, -341.0, -338.6);
    F.box(C.metal, 689.7, 708.1, 5.1, 5.2, -345.8, -345.6); F.box(C.metal, 707.9, 712.6, 6.0, 6.1, -345.8, -333.7);
    // the patio before the windows: picnic tables, benches, planter strips, A-frame signs
    for (const [x, z] of [[693.4, -349.6], [697.2, -349.8], [708.4, -349.6]]) H.picnic(x, z, 0);
    for (const [x, z] of [[690.0, -351.0], [711.6, -351.0]]) { F.box(C.wood, x - 1.0, x + 1.0, 0.42, 0.48, z - 0.22, z + 0.22); F.box(C.metal, x - 0.9, x - 0.8, 0, 0.42, z - 0.2, z + 0.2); F.box(C.metal, x + 0.8, x + 0.9, 0, 0.42, z - 0.2, z + 0.2); kit.collideBox(x, z, 2.0, 0.5, 0, 0.5); }
    for (const x of [693.5, 708.5]) { F.box(C.mulch, x - 2.4, x + 2.4, 0.02, 0.06, -353.0, -352.0); for (let k = 0; k < 4; k++) kit.shrub(x - 1.8 + k * 1.2, 0.05, -352.5, 0.6, 0.5, [1.05, 1.0, 0.75]); }
    { const fr = F.frame(712.6, -351.6, 0, -1); void fr; F.site(0, 0, 0); F.box(K.blueSign, 712.0, 712.1, 0, 1.0, -352.4, -351.6); }
  },

  // ---------------------------------------------------------------- Taco Bell (1003 W University)
  tacoBell({ F, G, C, K, kit, H }) {
    if (!kit.footprint('w265352416')) return;
    const W = K.tbWhite, GY = K.tbGrey, PU = K.purple;
    const m = H.mass({ x0: 507.6, x1: 525.8, z0: -987.3, z1: -975.2, E: 3.7, yb: 0.12, wall: W, base: GY, winO: { frame: GY },
      band: { p: PU, y0: 3.05, y1: 3.3 }, rows: [{ y0: 1.0, y1: 2.5, w: 1.5 }], bay: 4.2,
      roof: { type: 'hip', pitch: 0.6, ov: 0.25, p: K.seamDk, soffit: GY },
      sides: {
        n: { noWin: true, fn: (fr, L) => {
          // u runs west from the east corner: glass corner dining room, the grey entry tower with the name, the door
          const ud = 525.8 - 516.7;
          F.fq(GY, fr, 0.3, 6.0, 0.4, 2.8, -0.01); F.fq(F.GL, fr, 0.4, 5.9, 0.5, 2.7, -0.02); for (let u = 1.5; u < 5.9; u += 1.1) F.fq(GY, fr, u - 0.04, u + 0.04, 0.5, 2.7, -0.025);
          F.fbox(GY, fr, ud - 2.3, ud + 2.3, 0, 6.4, -0.5, 0.02);
          F.fbox(C.metal, fr, ud - 2.45, ud + 2.45, 6.4, 6.55, -0.62, 0.05);
          F.fbox(PU, fr, ud - 2.38, ud + 2.38, 4.55, 5.75, -0.58, 0.02);
          F.letters(C.white, fr, 'TACO BELL', ud, 4.93, 0.42, 0.46, -0.59, 0.16);
          F.fq(C.black, fr, ud - 1.0, ud + 1.0, 0.12, 2.5, -0.51); F.fq(F.GL, fr, ud - 0.9, ud + 0.9, 0.15, 2.4, -0.52); F.fq(C.black, fr, ud - 0.03, ud + 0.03, 0.15, 2.4, -0.53);
          F.fbox(C.metal, fr, ud - 1.6, ud + 1.6, 2.75, 2.9, -1.6, -0.5);
          for (const u of [12.0, 15.6]) G.fw(fr, u, 1.0, 2.5, 1.6, { frame: GY });
          F.fq(PU, fr, ud + 3.5, ud + 4.3, 0.9, 2.2, -0.02);
          G.walk(fr, ud, 2.0, -1.6, 16, C.conc);
        } },
        e: { noWin: true, fn: (fr, L) => { F.fq(GY, fr, L - 6.0, L - 0.3, 0.4, 2.8, -0.01); F.fq(F.GL, fr, L - 5.9, L - 0.4, 0.5, 2.7, -0.02); for (let u = L - 4.8; u < L - 0.4; u += 1.1) F.fq(GY, fr, u - 0.04, u + 0.04, 0.5, 2.7, -0.025); G.fw(fr, 2.5, 1.0, 2.4, 1.2, { frame: GY }); } },
        w: { noWin: true, fn: (fr, L) => { G.fw(fr, L * 0.5, 1.0, 2.0, 1.4, { frame: GY }); F.fbox(C.metal, fr, L * 0.5 - 1.3, L * 0.5 + 1.3, 2.4, 2.55, -1.0, 0.02); F.letters(C.white, fr, 'DRIVE THRU', L * 0.5, 2.62, 0.16, 0.17, -0.03, 0.15); } },
      },
    });
    void m;
    F.site(0, 0, 0);
    for (const [x, z] of [[505.5, -989.5], [527.8, -989.5]]) { F.box(GY, x - 0.6, x + 0.6, 0, 0.45, z - 0.6, z + 0.6); kit.shrub(x, 0.45, z, 0.7, 1.0, G.BOXW); kit.collideBox(x, z, 1.2, 1.2, 0, 0.45); }
  },

  // ---------------------------------------------------------------- Hot Wok Express (1102 W University)
  hotWok({ F, G, C, K, kit, H }) {
    G.block({
      id: 'w265352417', n: 1, fh: 3.4, yb: 0.12, gh: 3.4, E: 3.5, wall: K.hwBlock, door: false, grounds: false,
      win: { w: 1.6, h: 1.4, s: 1.0, bay: 3.4, frame: C.white },
      roof: { type: 'mansard', pitch: 1.3, inset: 0.9, ov: 0.75, p: K.hwRed, deck: C.membDk, soffit: K.hwRed },
      edge: (e, c) => {
        F.fq(C.white, e.fr, 0, e.L, 0.12, 0.7, -0.012);
        if (Math.abs(e.fr.n[2] - 1) > 0.15 || e.L < 9) return false;
        // the glass front between dark block piers, the yellow sign board above the mansard
        const fr = e.fr, L = e.L;
        F.fq(C.white, fr, 1.0, L - 1.0, 0.7, 2.9, -0.012); F.fq(F.GL, fr, 1.1, L - 1.1, 0.8, 2.8, -0.03); for (let u = 1.1 + 1.6; u < L - 1.2; u += 1.6) F.fq(C.white, fr, u - 0.04, u + 0.04, 0.8, 2.8, -0.037);
        for (let u = 1.6; u < L - 1.5; u += 1.6) F.fq(K.yellow, fr, u - 0.55, u + 0.55, 0.9, 1.3, -0.044);
        H.door(fr, L - 2.0, 0.12, { w: 1.0, h: 2.2, p: C.black, frame: C.white, dep: -0.04 });   // in front of the glass, mullions and bands
        for (const u of [0.5, L - 0.5]) F.fbox(K.hwBlock, fr, u - 0.55, u + 0.55, 0, 4.9, -0.35, 0.02);
        F.fbox(K.red, fr, 2.2, L - 2.2, 4.4, 5.6, -1.0, -0.8); F.fbox(K.yellow, fr, 2.4, L - 2.4, 4.5, 5.5, -1.06, -0.98);
        F.letters(K.red, fr, 'HOT WOK EXPRESS', L / 2, 4.95, 0.36, 0.4, -1.07, 0.16);
        F.letters(C.black, fr, 'CHINESE FAST FOOD', L / 2, 4.6, 0.16, 0.17, -1.07, 0.14);
        for (const u of [3.0, L - 3.0]) F.fbox(C.metal, fr, u - 0.06, u + 0.06, 3.5, 4.4, -0.95, -0.2);
        G.pad(C.conc, fr, 0, L, 0, -2.5, 0.04);
        return true;
      },
    });
    H.picnic(400.0, -1016.5, 0.0);
  },

  // ---------------------------------------------------------------- Tri-Color Locksmith (1002 W University)
  triColor({ F, G, C, K, kit, H, cars }) {
    if (!kit.footprint('w284332683')) return;
    const WB = K.brickWhite, WD = P_('#7a6048', F), wo = { frame: C.bronze, mull: true, sill: C.conc };
    H.mass({ x0: 529.5, x1: 541.3, z0: -1044.0, z1: -1030.4, E: 3.6, yb: 0.12, wall: WB, base: C.concDk, rows: [{ y0: 1.0, y1: 2.3, w: 1.2 }], winO: wo, bay: 3.6,
      roof: { type: 'gable', axis: 'z', pitch: 0.45, ov: 0.3, p: C.shingle, soffit: WD, gableP: WB }, attic: false, sides: { s: { hidden: true } } });
    // the front part with the weathered wood gable over University, the storefront windows and the side entry
    const m = H.mass({ x0: 530.9, x1: 541.3, z0: -1030.4, z1: -1021.7, E: 3.6, yb: 0.12, wall: WB, base: C.concDk, winO: wo,
      roof: { type: 'gable', axis: 'z', pitch: 0.55, ov: 0.4, p: C.shingle, soffit: WD, gableP: WD }, attic: false,
      sides: {
        n: { hidden: true },
        s: { noWin: true, fn: (fr, L) => {
          for (let u = 0.25; u < L; u += 0.3) F.fq(P_('#5f4a37', F), fr, u - 0.03, u + 0.03, 3.6, 3.6 + (L / 2 - Math.abs(u - L / 2)) * 0.55 - 0.05, -0.012);
          F.fbox(C.white, fr, -0.35, L + 0.35, 3.3, 3.75, -0.4, 0.02);
          F.letters(C.dark, fr, 'TRI COLOR LOCKSMITH', L / 2, 3.4, 0.24, 0.26, -0.41, 0.15);
          for (const [a, b] of [[0.8, 4.0], [4.6, 7.8]]) { F.fq(C.bronze, fr, a - 0.1, b + 0.1, 0.6, 2.8, -0.012); F.fq(F.GL, fr, a, b, 0.7, 2.7, -0.03); F.fq(C.bronze, fr, (a + b) / 2 - 0.04, (a + b) / 2 + 0.04, 0.7, 2.7, -0.035); }
          H.door(fr, 9.0, 0.12, { w: 0.9, h: 2.2, p: C.white, frame: C.bronze });
        } },
        w: { noWin: true, fn: (fr, L) => {
          // the game's shop door is here (x 530.8, z -1026): a glass door under a small canopy with the name
          const u = 4.4;
          H.door(fr, u, 0.12, { w: 1.0, h: 2.2, p: C.white, frame: C.bronze });
          F.fbox(C.metal, fr, u - 1.0, u + 1.0, 2.6, 2.75, -1.2, 0.02);
          F.fq(K.blueSign, fr, u + 1.0, u + 2.6, 1.2, 2.2, -0.02); F.letters(C.white, fr, 'LOCKS', u + 1.8, 1.75, 0.18, 0.2, -0.03, 0.15); F.letters(C.white, fr, 'KEYS', u + 1.8, 1.4, 0.18, 0.2, -0.03, 0.15);
          G.walk(fr, u, 1.4, 0, 6, C.conc);
        } },
      } });
    void m;
    for (const x of [533.3, 536.0, 538.7]) H.car(cars, x, -1017.2, Math.PI / 2);   // noses short of the University Ave sidewalk
  },

  // ---------------------------------------------------------------- Carle Facilities Administration (401 W University)
  facAdmin({ F, G, C, K, kit, H }) {
    H.blk({
      id: 'w651220221', fd: [0, -1], shopsOn: false, n: 1, fh: 3.4, yb: 0.15, gh: 3.4, E: 3.6, wall: K.brickCarle, door: false, grounds: true,
      win: { w: 3.0, h: 1.35, s: 1.05, bay: 4.0, frame: C.bronze, mull: true, t: 0.08 },
      roof: { type: 'hip', pitch: 0.25, cap: 4, ov: 0.7, p: K.seamGrey, soffit: C.dark, fascia: C.dark },
      skip: (e, k, f, u) => Math.abs(e.fr.n[2] + 1) < 0.1 && Math.abs(u - e.L / 2) < 2.4,
      edge: (e, c) => {
        // brick piers between the ribbon windows
        const L = e.L, nb = Math.max(1, Math.round((L - 2) / 4.0)), b = (L - 2) / nb;
        for (let k = 0; k <= nb; k++) { const u = 1 + b * k; F.fbox(K.brickCarle, e.fr, u - 0.35, u + 0.35, 0, c.E, -0.18, 0.02); }
        G.pad(K.gravel, e.fr, -0.6, L + 0.6, 0, -1.1, 0.03);
        if (Math.abs(e.fr.n[2] + 1) > 0.1) return false;
        const fr = e.fr, u = 964.7 - 953.3;
        F.fbox(K.brickCarle, fr, u - 1.6, u + 1.6, 0, c.E, -0.6, 0.02);
        F.fq(C.bronze, fr, u - 0.85, u + 0.85, 0.15, 2.6, -0.61); F.fq(F.GL, fr, u - 0.75, u + 0.75, 0.2, 2.5, -0.62); F.fq(C.bronze, fr, u - 0.03, u + 0.03, 0.2, 2.5, -0.63);
        F.fq(C.dark, fr, u - 1.3, u + 1.3, 2.75, 3.1, -0.61); F.letters(C.white, fr, 'FACILITIES', u, 2.85, 0.16, 0.17, -0.62, 0.14);
        F.steps(C.conc, fr, u - 1.4, u + 1.4, 0.15, 1, 0.5, -0.6); G.walk(fr, u, 2.0, -1.1, 14, C.conc);
        G.sign(fr, u + 5.0, -3.4, ['CARLE', 'FACILITIES ADMINISTRATION']);
        return false;
      },
    });
  },

  // ---------------------------------------------------------------- the Carle service block north of University
  carleService({ F, G, C, K, kit, H }) {
    G.block({
      id: 'w651220239', n: 1, fh: 7.6, yb: 0, gh: 7.6, E: 8.0, wall: K.brickCarle, door: false, lite: false,
      win: { w: 1.6, h: 0.9, s: 5.8, bay: 6.0, frame: C.dark, mull: true },
      bands: [{ y0: 0.0, y1: 0.6, p: C.concDk, out: 0.03 }],
      roof: { type: 'flat', par: 0.9, cope: C.dark, p: C.membDk, wallP: C.dark },
      edge: (e, c) => {
        // brick pilasters every six metres, a dark metal band at the top, service doors and louvres on the long sides
        const L = e.L;
        for (let u = 0.4; u <= L - 0.3; u += (L - 0.8) / Math.max(1, Math.round((L - 0.8) / 6))) F.fbox(K.brickCarle, e.fr, u - 0.3, u + 0.3, 0, c.E, -0.22, 0.02);
        F.fbox(C.dark, e.fr, -0.05, L + 0.05, c.E - 0.9, c.E + 0.9, -0.3, 0.02);
        if (L > 20) {
          const fr = e.fr;
          F.fq(C.metal, fr, L * 0.3 - 1.8, L * 0.3 + 1.8, 0.05, 3.8, -0.02); for (let y = 0.4; y < 3.7; y += 0.4) F.fq(C.alu, fr, L * 0.3 - 1.75, L * 0.3 + 1.75, y - 0.02, y + 0.02, -0.03);
          F.fbox(C.concDk, fr, L * 0.3 - 2.2, L * 0.3 + 2.2, 3.9, 4.1, -0.8, 0.02);
          H.door(fr, L * 0.62, 0, { w: 1.0, h: 2.2, p: C.metal, frame: C.dark, glass: false });
          for (const u of [L * 0.75, L * 0.82]) { F.fq(C.alu, fr, u - 0.8, u + 0.8, 2.6, 3.6, -0.02); for (let y = 2.7; y < 3.55; y += 0.12) F.fq(C.dark, fr, u - 0.75, u + 0.75, y, y + 0.04, -0.03); }
        }
        return false;
      },
      after: (c) => { for (const t of [0.15, 0.45, 0.7]) { const p = c.ring[Math.floor(t * c.ring.length)]; const q = [p[0] * 0.4, p[1] * 0.4]; G.plant(q[0], q[1], c.E, 4.0, 2.4, 1.8); } },
    });
  },

  // ---------------------------------------------------------------- St. Patrick parish hall (on Main)
  parishHall({ F, G, C, K, kit, H }) {
    G.block({
      id: 'w651220134', n: 1, fh: 3.1, yb: 0.12, gh: 3.1, E: 3.2, wall: P_('#cdb999', F), door: false,
      win: { w: 2.2, h: 1.2, s: 1.1, bay: 3.6, frame: C.bronze, mull: true },
      base: { h: 0.4, p: K.rough },
      roof: { type: 'mansard', pitch: 1.25, inset: 1.6, ov: 0.45, p: K.shingleDk, deck: C.membDk, soffit: C.bronze },
      skip: (e, k, f, u) => Math.abs(e.fr.n[2] - 1) < 0.1 && e.L > 10 && e.L < 13 && Math.abs(u - e.L / 2) < 2.6,
      edge: (e, c) => {
        for (const u of [0.45, e.L - 0.45]) F.fbox(K.rough, e.fr, u - 0.45, u + 0.45, 0, c.E, -0.2, 0.02);
        if (!(Math.abs(e.fr.n[2] - 1) < 0.1 && e.L > 10 && e.L < 13)) return false;
        // the glass entry facing Main, benches either side
        const fr = e.fr, u = e.L / 2;
        F.fq(C.bronze, fr, u - 1.6, u + 1.6, 0.12, 2.6, -0.01); F.fq(F.GL, fr, u - 1.5, u + 1.5, 0.15, 2.5, -0.02); for (const du of [-0.75, 0, 0.75]) F.fq(C.bronze, fr, u + du - 0.03, u + du + 0.03, 0.15, 2.5, -0.03);
        F.fq(K.redTrim, fr, u - 1.6, u + 1.6, 2.6, 2.9, -0.012);
        for (const s of [-1, 1]) G.bench(fr, u + s * 3.0, -0.8);
        G.walk(fr, u, 3.0, 0, 30, C.conc);
        return false;
      },
    });
  },

};

// a stone-bucket paint from a colour (for one-off colours)
function P_(c, F) { return F.P('stone', c); }
