// Campustown towers north of Springfield (round 10): the blocks between Stoughton Street and Park Street, Third
// Street to Wright Street, plus the strip along the north side of University Avenue east of Wright. Every building
// of the area's census list is fitted to its OSM outline; heights and storey counts are from Street View
// (May 2026) rather than OSM, which is often wrong here:
//  - Latitude (608 E University, 2016): six storeys. Red brick on a limestone-coloured precast base, a grey
//    fibre-cement top storey under a thin metal coping, stacks of recessed balconies lined in grey panel, grey
//    stair bays, white-framed single and paired windows with precast sills, garage louvres and corner shopfronts
//    (Chili Bistro, Hey Bobo Cafe) on University, two podium courtyards, a rooftop terrace with a rust pergola.
//  - Latitude West (506 E University): the same family at five storeys, three courtyards, the West Garage entry and
//    CrossFit on the corner, a pergola terrace on the west wing.
//  - Octave (202 and 210 S Fourth, Gilbane 2019): seven and six storeys. Two storeys of brown brick, then panels of
//    white, coral and charcoal with a projecting grey frame round the centre bays, a dark entry canopy.
//  - 408 E White (MHM Properties): six storeys of charcoal brick with white precast floor bands, a centre stack of
//    curved balconies under a curved roof cap, buff brick end walls with stacked balconies.
//  - 401 and 407 E University (Hardwick): five storeys of white paint and navy lap siding with false gables, white
//    projecting balconies, a glazed ground floor.
//  - 501 E University (State Farm on the ground floor): five storeys of charcoal brick with red brick bays.
//  - 505 E Clark: buff brick with stacked balconies over a garage ramp and a timber gable; 504 E Stoughton: a slim
//    six-storey white and grey tower on an orange base; 405 E Clark: a pair of three-storey townhouse blocks (dark
//    brick, taupe panel, teal corners, overhanging roofs); 204 S Fifth: four storeys of siding over tuck-under
//    parking.
//  - The Fifth / Sixth Street walk-ups (1960s-80s): three and four storeys of brown brick with tan spandrel stacks,
//    red brick under white siding, buff brick with balconies, vinyl siding; old two-storey frame houses with gables
//    and porches.
//  - Commercial: the U-Haul self-storage (ribbed metal, overhead doors, mural, trucks), AutoZone, the 500-block strip
//    (Yatai, Champaign Foundation Repair Experts, Champaign Food & Liquor, JB Hawks), Circle K, Car-X, Far East
//    Grocery, Eastern Engineering, The HDF Group, College Chefs, Planned Parenthood, Bethel AME Church; east of Wright
//    the Medical Office Building, ImpactLife, Perkins, Hampton Inn, and the Durst Cycle block.
// Shop doors from game.interiors.doors each get a storefront door, a canopy and a plain-text name above it.
// Cost: hall-kit's five merged meshes plus one instanced mesh of parked cars (6 draw calls).
export const meta = {
  name: 'Campustown towers north of Springfield (round 10)',
  osm: ['r20964020', 'w286198564', 'r15798712', 'w1373411256', 'w238267975', 'w523951920', 'w1092960575', 'w286198559', 'w619863663', 'w619863672',
    'w286198554', 'w286198549', 'w513188280', 'r3795330', 'w512124274', 'w619863664', 'w245375000', 'w512124275', 'w266066622', 'w546353377',
    'w867806191', 'w284332667', 'w511565052', 'w513425585', 'w284332675', 'w286198562', 'w546353378', 'w292815519', 'w238267977', 'w245487849',
    'w511577340', 'w245487844', 'w619863671', 'w513145181', 'w512124276', 'w245375022', 'w511577342', 'w520409759', 'w511565051', 'w511575869',
    'w245375040', 'w245487847', 'w512124277', 'w546353382', 'w513154494', 'w511565048', 'w521856714', 'w245487821', 'w511565049', 'w521304738',
    'w512124279', 'w512124280', 'w513183602', 'w286198557', 'w513183610', 'w513183603', 'w513154489', 'w513188278', 'w513188279', 'w286198556',
    'w513154490', 'w511565050', 'w511575870', 'w513425584', 'w511565046', 'w245487835', 'w245487836', 'w245487850', 'w286198552', 'w511565047',
    'w245487830', 'w513154488', 'w245487832', 'w245487828', 'w511565045', 'w513183606', 'w292815767', 'w286198546', 'w245487843', 'w513183604',
    'w286198558', 'w245375016', 'w245487827', 'w245374999', 'w520407400'],
};
import { makeHall } from './hall-kit.js';
import { makeTowerParts } from './campustown-towers-north-parts.js';
import { parkedCars } from './car-kit.js';

export function build(kit) {
  const { THREE } = kit;
  const H = makeHall(kit);
  const { BR, TR, GL, MT, RF } = H;
  const T = makeTowerParts(kit, H);
  const { C } = T;
  const rnd = H.mkRnd(4021);
  const built = new Set();
  const cars = [];
  const fp = (id) => { const f = kit.footprint(id); return f && f.outer && f.outer.length > 2 ? f : null; };
  const safe = (name, fn) => { try { fn(); } catch (e) { console.warn('campustown-towers-north: ' + name + ' ' + (e && e.stack || e)); } };
  const hash = (s) => { let h = 2166136261; for (const ch of s) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return ((h >>> 0) % 10000) / 10000; };

  // shop doors (game.interiors.doors) on the buildings of this module: name, x, z
  const DOORS = [
    ['The HDF Group', -469.35, -1008.35], ['College Chefs', -437.75, -1094.6], ['CrossFit', -400.3, -1007.65], ['Yatai', -351.8, -962.4],
    ['State Farm', -392.55, -969.9], ['Champaign Foundation Repair Experts', -326.05, -963.1], ['Champaign Food & Liquor', -312.05, -963.25],
    ['JB Hawks Tobacco and Vape', -304.45, -963.3], ['Hey Bobo Cafe', -179.15, -1009.7], ['Chili Bistro', -195.6, -1009.8],
    ['Durst Cycle and Fitness', 298.2, -1015.3], ['Freeway Insurance', 278.8, -1024.6], ["Principal's Scholars Program", 277, -1041.25],
    ['Hazardous Materials Training', 277, -1046.45], ['Far East Grocery', -428.25, -927.1], ['Eastern Engineering', -511.7, -1008.95],
    ['Planned Parenthood', -671.35, -690.65], ['Perkins', 152, -1017.75], ['Car-X', -252.65, -965.45], ['Circle K', -211.45, -964],
    ['Hampton Inn', 224.8, -1077.2],
  ];
  // the shop door on edge e within u0..u1 (ground storey cells), or null
  function doorOn(e, u0, u1) {
    const P0 = e.F.P(0, 0);
    for (const d of DOORS) {
      const u = (d[1] - P0[0]) * e.F.d[0] + (d[2] - P0[2]) * e.F.d[2], off = Math.abs((d[1] - P0[0]) * e.F.n[0] + (d[2] - P0[2]) * e.F.n[2]);
      if (off < 1.2 && u >= u0 - 0.01 && u < u1) return d[0];
    }
    return null;
  }
  const same = (e, f) => !!f && !e.court && e.i === f.i;
  const facing = (e, dir) => (dir === 'N' ? e.nz < -0.8 : dir === 'S' ? e.nz > 0.8 : dir === 'E' ? e.nx > 0.8 : e.nx < -0.8);
  // street grid for picking the street face of the small buildings: x of the north-south streets, z of the east-west
  const SX = [-700, -545, -418, -275, -150], SZ = [-680, -783, -888, -997, -1107];
  function streetDist(e) {
    let best = 1e9;
    if (Math.abs(e.nx) > 0.7) for (const x of SX) { const d = (x - e.mx) * Math.sign(e.nx); if (d > 0) best = Math.min(best, d); }
    if (Math.abs(e.nz) > 0.7) for (const z of SZ) { const d = (z - e.mz) * Math.sign(e.nz); if (d > 0) best = Math.min(best, d); }
    return best;
  }
  const streetEdge = (es) => { let b = null, bd = 1e9; for (const e of es) { if (e.court || e.L < 5) continue; const d = streetDist(e) - e.L * 0.15; if (d < bd) { bd = d; b = e; } } return b || es[0]; };
  // a short entry walk from a door out toward the street sidewalk
  function entryWalk(e, u, len) { const a = e.F.P(u, 0, 0), b = e.F.P(u, 0, -Math.min(len, 14)); T.walkAB([a[0], a[2]], [b[0], b[2]], 1.6); }
  const levels = (g, fh, n) => { const Y = [0, g]; for (let i = 1; i < n; i++) Y.push(g + fh * i); return Y; };

  // ================================================================ generic walk-ups and houses
  const WALK = {
    spandrel: { paints: { br: [BR, '#6b3d2f'], sp: [TR, '#cbb68e'] }, frame: '#d9d2c2' },
    redSiding: { paints: { br: [BR, '#8f4131'], sd: [TR, '#e6e4dc'] }, frame: '#f2f2ee' },
    buff: { paints: { br: [BR, '#c3a37a'] }, frame: '#efece4' },
    tan: { paints: { br: [BR, '#a77d58'] }, frame: '#ece8de' },
    brown: { paints: { br: [BR, '#5e3a2e'] }, frame: '#e8e4da' },
    vinylB: { paints: { sd: [TR, '#a8b7c5'] }, frame: '#f4f4f0' },
    vinylT: { paints: { sd: [TR, '#d6cab0'] }, frame: '#f4f4f0' },
    vinylG: { paints: { sd: [TR, '#b8bcbc'] }, frame: '#f4f4f0' },
  };
  function walkup(id, o = {}) {
    const f = fp(id); if (!f) return;
    const ring = T.clean(f.outer), hz = o.h ?? f.h;
    const n = o.n ?? Math.max(3, Math.min(5, Math.round((hz - 1.0) / 3.0)));
    const keys = Object.keys(WALK), style = o.style || keys[Math.floor(hash(id) * keys.length)], W = WALK[style];
    const Y = levels(3.2, 2.95, n), es = T.edges(ring), se = streetEdge(es), mid = se.L / 2;
    const balc = style === 'buff' || style === 'redSiding';
    const roofC = ['#8e9092', '#a9a7a0', '#77797b', '#b4ab98', '#9a9d9f'][Math.floor(hash(id + 'roof') * 5)];
    T.tower(ring, f.holes || [], {
      roofC, Y, par: style.startsWith('vinyl') ? 0.3 : 0.75, bay: 3.5, paints: W.paints, frame: W.frame, lo: !!o.lo, sill: style.startsWith('vinyl') ? null : '#cfc7b6',
      balc: { rail: style === 'buff' ? '#4e3c30' : '#f0f0ec', slab: '#c8c2b6', d: 1.3 },
      cell(fl, e, k, nb, ctx) {
        const um = (ctx.u0 + ctx.u1) / 2, onSt = same(e, se);
        let p = W.paints.br ? 'br' : 'sd';
        if (style === 'redSiding' && fl >= 2) p = 'sd';
        if (style === 'spandrel') p = (k % 2 === 0) ? 'sp' : 'br';
        if (fl === 0 && onSt && Math.abs(um - mid) < (ctx.u1 - ctx.u0) / 2 + 0.01) return { p: style === 'spandrel' ? 'br' : p, t: 'd', w: 1.9, dw: 1.0, head: 0.6, fr: '#3a3f42' };
        if (style === 'spandrel' && k % 2 === 1) return { p, t: 'n' };
        if (balc && onSt && fl >= 1 && nb >= 3 && (k === 1 || k === nb - 2)) return { p, t: 'bp', w: 1.7, bw: 2.6 };
        return { p, t: 'w', w: style === 'spandrel' ? 1.15 : 1.25, lo: !onSt };
      },
      onEdge(e, F, L) {
        if (style === 'redSiding' && !e.court) H.slab(TR, '#d6d0c4', F, 0, L, Y[2] - 0.12, Y[2] + 0.06, -0.06, 0);
      },
    });
    const top = Y[n] + (style.startsWith('vinyl') ? 0.3 : 0.75);
    if (o.mansard ?? (style === 'brown' || style === 'spandrel')) T.mansard(ring, top - 1.3, 1.3, 0.55, '#4a3f38');
    T.roofClutter(ring, Y[n] + 0.12, Math.max(1, Math.round(T.area(ring) / 220)), rnd);
    // stoop and entry walk on the street face
    const p = se.F.P(mid, 0, -1.0); H.slab(TR, C.conc, se.F, mid - 1.4, mid + 1.4, 0, 0.18, -1.6, 0);
    entryWalk(se, mid, streetDist(se) - 4);
    built.add(id);
    void p;
  }
  // a two-storey frame house: lap siding, white trim, gable roof along its long side, a front porch on the street
  const HOUSE_C = ['#d7cdb5', '#a9b8c4', '#e7e3d8', '#b9b2a2', '#c9b79a', '#8ea08f', '#c7c9c4', '#a8937a'];
  function house(id) {
    const f = fp(id); if (!f) return;
    const ring = T.clean(f.outer), o = T.obb(ring), col = HOUSE_C[Math.floor(hash(id) * HOUSE_C.length)];
    const es = T.edges(ring), se = streetEdge(es), mid = se.L / 2, Y = [0, 3.1, 5.9];
    T.tower(ring, [], {
      Y, par: 0, bay: 3.0, paints: { sd: [TR, col] }, frame: '#f4f4f0', roof: false,
      cell(fl, e, k, nb, ctx) {
        const um = (ctx.u0 + ctx.u1) / 2;
        if (fl === 0 && same(e, se) && Math.abs(um - mid) < (ctx.u1 - ctx.u0) / 2 + 0.01) return { p: 'sd', t: 'd', w: 1.1, dw: 1.0, head: 0.75, fr: '#f4f4f0', m: 0.4 };
        return { p: 'sd', t: 'w', w: 0.95, sill: fl === 0 ? 0.9 : 0.8, head: 0.5, lo: !same(e, se) };
      },
    });
    H.ext(TR, '#9b968c', kit.offset(ring, 0.05), 0, 0.55, [kit.offset(ring, -0.3)]);   // foundation
    const along = o.hu >= o.hv;
    const oo = along ? o : { ...o, ang: o.ang + Math.PI / 2, hu: o.hv, hv: o.hu, W: (u, v) => o.W(-v, u) };
    T.gable(oo, Y[2], 0.72, 0.45, hash(id + 'r') < 0.5 ? '#4f4b48' : '#5d5650', TR, col);
    // porch: deck, posts, shed roof
    const F = se.F, pw = Math.min(se.L - 1.0, 6.0), u0 = mid - pw / 2, u1 = mid + pw / 2, pd = 2.2;
    H.slab(TR, '#b9b3a8', F, u0, u1, 0, 0.5, -pd, 0);
    for (const u of [u0 + 0.15, u1 - 0.15]) { const q = F.P(u, 0, -pd + 0.15); H.bx(MT, '#f2f2ee', q[0] - 0.08, q[0] + 0.08, 0.5, 2.9, q[2] - 0.08, q[2] + 0.08); kit.collideCircle(q[0], q[2], 0.12, 3); }
    H.quad(RF, '#4f4b48', F.P(u0 - 0.2, 2.95, -pd - 0.3), F.P(u1 + 0.2, 2.95, -pd - 0.3), F.P(u1 + 0.2, 3.5, 0), F.P(u0 - 0.2, 3.5, 0), [F.n[0], 3, F.n[2]]);
    H.fq(TR, '#f2f2ee', F, u0 - 0.2, u1 + 0.2, 2.75, 2.95, -pd - 0.3);
    T.railing(F, u0 + 0.2, mid - 0.7, 0.5, -pd + 0.1, '#f2f2ee', 0.9);
    T.railing(F, mid + 0.7, u1 - 0.2, 0.5, -pd + 0.1, '#f2f2ee', 0.9);
    H.slab(TR, C.conc, F, mid - 0.7, mid + 0.7, 0, 0.25, -pd - 0.7, -pd);
    const c = F.P(mid, 0, -pd / 2), rot = Math.atan2(F.d[2], F.d[0]);
    kit.collideBox(c[0], c[2], pw, pd, -rot, 0.5);
    entryWalk(se, mid, streetDist(se) - 4);
    built.add(id);
  }

  // ================================================================ LATITUDE (608 E University) and LATITUDE WEST (506)
  function latitude(id, n, o) {
    const f = fp(id); if (!f) return;
    const ring = T.clean(f.outer, 0.15), holes = (f.holes || []).map(h => T.clean(h, 0.15));
    const Y = levels(4.6, 3.0, n), top = Y[n] + 0.8;
    const BRICK = '#88432f', PANEL = '#9fa7ab', STAIR = '#838c91';
    T.tower(ring, holes, {
      Y, par: 0.8, bay: 3.15, courtBay: 4.4, sill: '#d5ccba', frame: '#eef0ec', glass: '#1d262c', headD: 0.6,
      paints: { br: [BR, BRICK], pn: [TR, PANEL], st: [TR, STAIR], bs: [TR, '#cfc6b3'] },
      balc: { in: '#a3aaae', rail: '#596065', d: 1.4 },
      store: { frame: '#2d3134', glass: '#2a3a44', sill: 0.9, canopy: '#30353a', signC: '#f4f2ec' },
      parP: (e, k, nb, below) => (below.p === 'st' ? 'st' : 'pn'),
      cell(fl, e, k, nb, ctx) {
        const topF = fl === n - 1, um = (ctx.u0 + ctx.u1) / 2;
        if (e.court) return fl === 0 ? { t: 'x' } : { p: topF ? 'pn' : 'br', t: k % 3 === 1 ? 'b' : 'w', w: 1.3 };
        const stair = nb > 8 && (k % 9 === 4), balc = nb > 6 && (k % 9 === 2 || k % 9 === 7);
        if (fl === 0) {
          const dn = doorOn(e, ctx.u0, ctx.u1);
          if (dn) return { p: 'br', t: 'd', name: dn, w: 2.6 };
          if (o.lobby && o.lobby(e, um, ctx)) return { p: 'st', t: 'd', name: o.lobbyName, w: 2.6 };
          if (o.store && o.store(e, um, ctx)) return { p: 'br', t: 's' };
          if (stair) return { p: 'st', t: 'w', w: 0.9, sill: 1.0 };
          if (facing(e, 'S') || facing(e, 'N')) return { p: 'br', t: 'l', w: 1.9, sill: 1.6, h: 1.0 };
          return { p: 'br', t: 'w', w: 1.3, sill: 1.2 };
        }
        if (stair) return { p: 'st', t: 'w', w: 0.85 };
        if (balc) return { p: topF ? 'pn' : 'br', t: 'b', w: 2.5 };
        return { p: topF ? 'pn' : 'br', t: (k % 2) ? 'w2' : 'w', w: (k % 2) ? 1.85 : 0.95 };
      },
      onEdge(e, F, L, rows, bw) {
        if (e.court) return;
        // precast base, the band over the shop storey, the band under the panel storey, the metal coping
        H.slab(TR, '#d3cab7', F, -0.03, L + 0.03, 0, 0.9, -0.05, 0);
        H.slab(TR, '#d3cab7', F, -0.04, L + 0.04, Y[1] - 0.3, Y[1] + 0.05, -0.1, 0);
        H.slab(TR, '#c9c4b9', F, -0.03, L + 0.03, Y[n - 1] - 0.12, Y[n - 1] + 0.06, -0.06, 0);
        H.slab(MT, '#8e979b', F, -0.15, L + 0.15, top - 0.05, top + 0.12, -0.25, 0.3);
        // panel joints on the top storey and the stair bays (one line a storey)
        for (let k = 0; k < rows[0].length; k++) {
          const c = rows[n - 1][k]; if (c.p === 'st') continue;
          H.fq(TR, '#8f979a', F, c.u0, c.u1, Y[n - 1] + 1.55, Y[n - 1] + 1.6, -0.005);
        }
      },
    });
    // podium decks in the courtyards (amenity terraces at the second floor)
    for (const h of holes) {
      H.ext(TR, '#b7b1a5', kit.offset(h, 0.05), Y[1] - 0.3, Y[1]);
      const ob = T.obb(h);
      for (const [u, v] of [[-ob.hu * 0.5, 0], [ob.hu * 0.5, 0]]) { const p = ob.W(u, v); H.cyl(TR, '#8c8579', 0.9, 0.9, 0.55, ob.cx + p[0], Y[1], ob.cz + p[1], 10); H.cyl(TR, '#4d6b35', 0.8, 0.6, 0.45, ob.cx + p[0], Y[1] + 0.55, ob.cz + p[1], 8); }
      const p = ob.W(0, ob.hv * 0.3); H.bx(MT, '#5c5148', ob.cx + p[0] - 1.6, ob.cx + p[0] + 1.6, Y[1], Y[1] + 0.45, ob.cz + p[1] - 0.3, ob.cz + p[1] + 0.3);
    }
    // rooftop: stair / elevator overruns, units, and the pergola terrace
    const ob = T.obb(ring);
    for (const u of [-ob.hu * 0.45, ob.hu * 0.1]) T.overrun(ob, u, -ob.hv * 0.6, 4.2, 5.0, Y[n] + 0.1, 3.0, '#9aa2a6');
    T.roofClutter(ring, Y[n] + 0.12, Math.round(T.area(ring) / 260), rnd, ob);
    if (o.pergola) {
      const [u0, u1] = o.pergola, v0 = -ob.hv + 1.4, v1 = -ob.hv + 7.5, y = Y[n] + 0.12;
      const Pw = (u, v, yy) => { const p = ob.W(u, v); return [ob.cx + p[0], yy, ob.cz + p[1]]; };
      H.ext(TR, '#c9bfae', T.rotRect(ob, u0, u1, v0, v1), y, y + 0.08);
      for (let u = u0 + 0.3; u <= u1 - 0.29; u += (u1 - u0 - 0.6) / Math.max(1, Math.round((u1 - u0) / 3.2))) for (const v of [v0 + 0.3, v1 - 0.3]) { const p = Pw(u, v, 0); H.bx(MT, '#9a5a35', p[0] - 0.12, p[0] + 0.12, y, y + 2.9, p[2] - 0.12, p[2] + 0.12); }
      for (const v of [v0 + 0.3, v1 - 0.3]) H.beam(MT, '#9a5a35', Pw(u0, v, y + 2.95), Pw(u1, v, y + 2.95), 0.2, 0.3);
      for (let u = u0 + 0.2; u <= u1 - 0.2; u += 0.55) H.beam(MT, '#a8653c', Pw(u, v0 - 0.2, y + 3.18), Pw(u, v1 + 0.2, y + 3.18), 0.07, 0.16);
      H.bx(MT, '#3f4245', ...(() => { const p = Pw((u0 + u1) / 2, (v0 + v1) / 2, 0); return [p[0] - 1.2, p[0] + 1.2, y, y + 0.45, p[2] - 0.5, p[2] + 0.5]; })());
    }
    built.add(id);
  }
  safe('Latitude', () => latitude('r15798712', 6, {
    store: (e, um, ctx) => facing(e, 'S') && (ctx.wx > -200 || ctx.wx < -259),
    lobby: (e, um, ctx) => facing(e, 'S') && ctx.u0 <= ctx.L / 2 && ctx.u1 > ctx.L / 2 && ctx.wx > -237 && ctx.wx < -200, lobbyName: 'Latitude',
    pergola: [22, 40],
  }));
  safe('Latitude West', () => latitude('r20964020', 5, {
    store: (e, um, ctx) => facing(e, 'S') && ctx.wx < -392,
    lobby: (e, um, ctx) => facing(e, 'S') && ctx.u0 <= 47 && ctx.u1 > 47 && ctx.wx > -360, lobbyName: 'West Garage',
    pergola: [-56, -38],
  }));

  // ================================================================ OCTAVE (202 and 210 S Fourth)
  function octave(id, n, seq, entry) {
    const f = fp(id); if (!f) return;
    const ring = T.clean(f.outer, 0.2), Y = levels(3.7, 3.0, n), top = Y[n] + 1.0;
    T.tower(ring, [], {
      Y, par: 1.0, bay: 3.1, frame: '#eceeea', glass: '#1d2730', headD: 0.5, sill: null,
      paints: { bb: [BR, '#5f4032'], pw: [TR, '#d9dcdb'], po: [TR, '#cd6a49'], pk: [TR, '#4a4e53'], pg: [TR, '#878c90'] },
      store: { frame: '#2b2e31', glass: '#26343d', canopy: '#2f3236', signC: '#eeeeea' },
      parP: (e, k, nb, below) => below.p === 'bb' ? 'pw' : below.p,
      cell(fl, e, k, nb, ctx) {
        const um = (ctx.u0 + ctx.u1) / 2;
        const vol = Math.floor(k / 3), p = seq[(vol + (e.i % 3)) % seq.length];
        if (fl <= 1) {
          if (fl === 0 && entry && entry(e, um, ctx)) return { p: 'bb', t: 'd', name: 'Octave', w: 3.2, head: 0.3, fr: '#2b2e31' };
          return { p: 'bb', t: 'w2', w: 1.7, fr: '#e9e6de' };
        }
        const fr = p === 'po' || p === 'pw' ? '#f1f1ee' : '#2e3236';
        if (p === 'pk' && k % 3 === 1) return { p, t: 'w', w: 0.9, fr };
        return { p, t: (k % 2) ? 'w2' : 'w', w: (k % 2) ? 1.9 : 1.2, fr };
      },
      onEdge(e, F, L, rows) {
        if (e.court) return;
        H.slab(TR, '#c9c2b4', F, -0.04, L + 0.04, Y[2] - 0.25, Y[2] + 0.05, -0.12, 0);   // precast band over the brick
        H.slab(MT, '#3d4145', F, -0.12, L + 0.12, top - 0.05, top + 0.14, -0.22, 0.3);    // dark coping
        // projecting grey frame round a run of three bays in the middle of long faces (storeys 3 to 6)
        if (L > 28) {
          const nb = rows[0].length, k0 = Math.floor(nb / 2) - 1, u0 = rows[0][Math.max(0, k0)].u0, u1 = rows[0][Math.min(nb - 1, k0 + 2)].u1;
          const ya = Y[2], yb = Y[Math.min(n, 6)] + 0.2, d = -0.7, c = '#7f858a';
          H.slab(TR, c, F, u0 - 0.35, u0, ya, yb, d, 0); H.slab(TR, c, F, u1, u1 + 0.35, ya, yb, d, 0);
          H.slab(TR, c, F, u0 - 0.35, u1 + 0.35, yb, yb + 0.4, d, 0); H.slab(TR, c, F, u0 - 0.35, u1 + 0.35, ya - 0.3, ya, d, 0);
          for (let y = Y[3]; y < yb - 1; y += 3.0) H.slab(TR, '#6d7378', F, u0, u1, y - 0.1, y + 0.1, d * 0.6, 0);
        }
        // panel joints, one line a storey, on the panel storeys
        for (let fl = 2; fl < n; fl++) H.fq(TR, '#6f7275', F, 0, L, Y[fl] - 0.03, Y[fl] + 0.03, -0.004);
      },
    });
    const ob = T.obb(ring);
    T.overrun(ob, ob.hu * 0.2, 0, 5, 5.5, Y[n] + 0.1, 3.2, '#4a4e53');
    T.roofClutter(ring, Y[n] + 0.12, Math.round(T.area(ring) / 200), rnd, ob);
    built.add(id);
  }
  safe('Octave 202', () => octave('w1373411256', 7, ['pw', 'po', 'pk', 'pw', 'pg', 'po'], (e, um, ctx) => facing(e, 'W') && ctx.u0 <= 18 && ctx.u1 > 18));
  safe('Octave 210', () => octave('w1092960575', 6, ['po', 'pw', 'pk', 'po', 'pg', 'pw'], null));

  // ================================================================ 408 E WHITE (MHM Properties)
  safe('MHM', () => {
    const id = 'w513188280', f = fp(id); if (!f) return;
    const ring = T.clean(f.outer), n = 6, Y = levels(3.5, 3.0, n), top = Y[n] + 1.0, es = T.edges(ring);
    const front = es.find(e => facing(e, 'N'));
    T.tower(ring, [], {
      Y, par: 1.0, bay: 3.0, frame: '#ecebe6', glass: '#1e272d', sill: null,
      paints: { ck: [BR, '#3c3e43'], bf: [BR, '#c8b48f'], gl: [TR, '#d9d6cd'] },
      balc: { rail: '#ecebe6', slab: '#d4d0c6', d: 1.4 },
      store: { frame: '#2d3134', glass: '#2a3943', canopy: '#e8e6df' },
      cell(fl, e, k, nb, ctx) {
        const mid = Math.abs((ctx.u0 + ctx.u1) / 2 - ctx.L / 2) < (ctx.u1 - ctx.u0) * 0.51;
        if (same(e, front)) {
          if (fl === 0) return mid ? { p: 'ck', t: 'd', w: 2.6, name: '408' } : (k % 3 === 1 ? { p: 'ck', t: 'g', w: 2.6 } : { p: 'ck', t: 's' });
          if (mid) return { p: 'ck', t: 'w2', w: 1.7, sill: 0.1, head: 0.35 };
          return { p: 'ck', t: 'w2', w: 2.0 };
        }
        if (fl === 0) return { p: 'bf', t: k % 2 ? 'g' : 'w', w: 2.4 };
        if (k % 4 === 1) return { p: 'bf', t: 'bp', w: 1.7, bw: 2.6 };
        return { p: 'bf', t: 'w', w: 1.3 };
      },
      onEdge(e, F, L) {
        const c = same(e, front) ? '#e4e1d8' : '#d6cfbf';
        for (let fl = 1; fl < n; fl++) H.slab(TR, c, F, -0.03, L + 0.03, Y[fl] - 0.18, Y[fl] + 0.12, -0.07, 0);
        H.slab(TR, '#e4e1d8', F, -0.1, L + 0.1, top - 0.3, top + 0.12, -0.2, 0.3);
        if (!same(e, front)) return;
        // the centre stack of curved balconies and its curved roof cap
        const um = L / 2, P0 = F.P(um, 0, 0), r = 1.9, rot = Math.atan2(F.n[0], F.n[2]);
        const half = (y0, y1, rr, col, M = TR) => { const g = new THREE.CylinderGeometry(rr, rr, y1 - y0, 12, 1, false, -Math.PI / 2, Math.PI); g.rotateY(rot); g.translate(P0[0], (y0 + y1) / 2, P0[2]); H.add(M, g, col); };
        for (let fl = 1; fl < n; fl++) {
          half(Y[fl] - 0.2, Y[fl], r, '#e2dfd6');
          for (let i = 0; i < 6; i++) {
            const a0 = -Math.PI / 2 + i / 6 * Math.PI, a1 = -Math.PI / 2 + (i + 1) / 6 * Math.PI;
            const q = (a, yy) => [P0[0] + Math.sin(a + rot) * (r - 0.05), yy, P0[2] + Math.cos(a + rot) * (r - 0.05)];
            H.beam(MT, '#efefec', q(a0, Y[fl] + 1.02), q(a1, Y[fl] + 1.02), 0.06, 0.06);
            H.quad(MT, '#d5d7d6', q(a0, Y[fl] + 0.1), q(a1, Y[fl] + 0.1), q(a1, Y[fl] + 0.98), q(a0, Y[fl] + 0.98), [Math.sin((a0 + a1) / 2 + rot), 0, Math.cos((a0 + a1) / 2 + rot)]);
          }
        }
        half(top - 0.2, top + 0.55, r + 0.3, '#e8e6df');
        // stone-clad ground floor piers
        H.slab(TR, '#bdb6a6', F, 0, L, 0, 0.8, -0.05, 0);
      },
    });
    const ob = T.obb(ring); T.overrun(ob, 0, 0, 4, 5, Y[n] + 0.1, 2.8, '#c8b48f'); T.roofClutter(ring, Y[n] + 0.12, 3, rnd, ob);
    built.add(id);
  });

  // ================================================================ 401 and 407 E UNIVERSITY (Hardwick)
  function hardwick(id, n) {
    const f = fp(id); if (!f) return;
    const ring = T.clean(f.outer), Y = levels(3.5, 2.9, n), top = Y[n] + 0.4, es = T.edges(ring);
    const front = es.filter(e => facing(e, 'N')).sort((a, b) => b.L - a.L)[0];
    const navy = (e, k, nb) => nb >= 5 ? (k >= Math.floor(nb * 0.3) && k < Math.ceil(nb * 0.7)) : e.L < 10;
    T.tower(ring, [], {
      Y, par: 0.4, bay: 3.0, frame: '#f2f2ee', glass: '#1d252b', sill: null,
      paints: { wh: [TR, '#e9e9e4'], nv: [TR, '#2c3342'], cm: [TR, '#e1e0da'], dk: [TR, '#303336'] },
      balc: { rail: '#f0f0ec', slab: '#e6e6e1', glassRail: true, d: 1.5 },
      store: { frame: '#1f2225', glass: '#25333c', canopy: false },
      cell(fl, e, k, nb, ctx) {
        const nvB = navy(e, k, nb), p = nvB ? 'nv' : 'wh';
        if (fl === 0) {
          const dn = doorOn(e, ctx.u0, ctx.u1); if (dn) return { p: 'dk', t: 'd', name: dn };
          if (same(e, front)) return { p: nvB ? 'dk' : 'cm', t: k % 3 === 2 ? 'n' : 's' };
          return { p: 'cm', t: 'w', w: 1.2, sill: 1.1 };
        }
        if (!nvB && (k % 3 === 1) && e.L > 9) return { p, t: 'bp', w: 1.7, bw: 2.7 };
        return { p, t: 'w', w: nvB ? 1.0 : 1.3, fr: '#f2f2ee' };
      },
      onEdge(e, F, L, rows) {
        // lap siding lines on the navy parts, a white fascia, false gables over the navy wings on the street face
        for (let k = 0; k < rows[1].length; k++) {
          const c = rows[1][k]; if (c.p !== 'nv') continue;
          for (let y = Y[1] + 0.3; y < top - 0.1; y += 0.3) H.fq(TR, '#3a4252', F, c.u0, c.u1, y - 0.02, y, -0.008);
        }
        H.slab(TR, '#f4f4f0', F, -0.15, L + 0.15, top - 0.25, top + 0.15, -0.3, 0.2);
        if (same(e, front)) {
          let a = -1, b = -1; rows[1].forEach((c, k) => { if (c.p === 'nv') { if (a < 0) a = c.u0; b = c.u1; } });
          if (a >= 0) {
            const um = (a + b) / 2, rise = (b - a) * 0.22;
            H.tri(TR, '#2c3342', F.P(a, top + 0.15, 0), F.P(b, top + 0.15, 0), F.P(um, top + 0.15 + rise, 0), F.n);
            for (const s of [a - 0.3, b + 0.3]) H.beam(TR, '#f4f4f0', F.P(s, top + 0.05, -0.15), F.P(um, top + 0.25 + rise, -0.15), 0.3, 0.25, F.n);
            // the roof slopes behind the gable
            const D = 6;
            H.quad(RF, '#4b4f55', F.P(a - 0.3, top + 0.15, 0), F.P(um, top + 0.15 + rise, 0), F.P(um, top + 0.15 + rise, D), F.P(a - 0.3, top + 0.15, D), [-F.d[0], 1, -F.d[2]]);
            H.quad(RF, '#4b4f55', F.P(um, top + 0.15 + rise, 0), F.P(b + 0.3, top + 0.15, 0), F.P(b + 0.3, top + 0.15, D), F.P(um, top + 0.15 + rise, D), [F.d[0], 1, F.d[2]]);
            H.tri(TR, '#2c3342', F.P(a, top + 0.15, D), F.P(um, top + 0.15 + rise, D), F.P(b, top + 0.15, D), [-F.n[0], 0, -F.n[2]]);
          }
          // gravel bed with boulders along the street face
          for (let u = 2; u < L - 2; u += 4.5 + rnd() * 2) { const p = F.P(u, 0, -1.6 - rnd()); H.add(TR, new THREE.DodecahedronGeometry(0.35 + rnd() * 0.3, 0).translate(p[0], 0.2, p[2]), '#7e786e'); }
        }
      },
    });
    T.roofClutter(ring, Y[n] + 0.12, 4, rnd);
    built.add(id);
  }
  safe('401 Hardwick', () => hardwick('w619863663', 5));
  safe('407 Hardwick', () => hardwick('w619863664', 5));

  // ================================================================ 501 E UNIVERSITY (State Farm on the ground floor)
  safe('501 E University', () => {
    const id = 'w867806191', f = fp(id); if (!f) return;
    const ring = T.clean(f.outer, 0.6), n = 5, Y = levels(4.0, 3.0, n), top = Y[n] + 0.6;
    T.tower(ring, [], {
      Y, par: 0.6, bay: 3.0, frame: '#2b2e31', glass: '#1d252b', sill: '#5a5b5e',
      paints: { ck: [BR, '#444347'], rb: [BR, '#a03f2d'], gf: [TR, '#3a3b3e'] },
      store: { frame: '#1e2023', glass: '#28363f', canopy: '#2b2d30', signC: '#f3f1ea' },
      cell(fl, e, k, nb, ctx) {
        const red = nb >= 5 ? (k === 1 || k === nb - 2) : k === 0;
        if (fl === 0) {
          const dn = doorOn(e, ctx.u0, ctx.u1); if (dn) return { p: 'gf', t: 'd', name: dn };
          if (facing(e, 'N')) return { p: 'gf', t: 's' };
          return { p: 'ck', t: k % 2 ? 'g' : 'w', w: 1.2 };
        }
        return { p: red ? 'rb' : 'ck', t: red ? 'w2' : 'w', w: red ? 1.8 : 1.15 };
      },
      onEdge(e, F, L) { H.slab(MT, '#2d2f32', F, -0.1, L + 0.1, top - 0.1, top + 0.12, -0.15, 0.3); H.slab(TR, '#77787a', F, -0.04, L + 0.04, Y[1] - 0.25, Y[1] + 0.05, -0.1, 0); },
    });
    T.roofClutter(ring, Y[n] + 0.12, 3, rnd);
    built.add(id);
  });

  // ================================================================ 505 E CLARK (buff brick, balconies, garage ramp, timber gable)
  safe('505 E Clark', () => {
    const id = 'r3795330', f = fp(id); if (!f) return;
    const ring = T.clean(f.outer, 0.3), holes = (f.holes || []).map(h => T.clean(h, 0.3)), n = 5, Y = levels(2.9, 2.85, n), top = Y[n] + 0.6;
    const es = T.edges(ring), front = es.filter(e => facing(e, 'S')).sort((a, b) => b.L - a.L)[0];
    T.tower(ring, holes, {
      Y, par: 0.6, bay: 3.0, frame: '#efebe2', glass: '#1e262b', sill: '#d9cdb7',
      paints: { bf: [BR, '#c9a882'], gr: [TR, '#9e9488'] },
      balc: { rail: '#5a4434', slab: '#cfc6b6', d: 1.5 },
      cell(fl, e, k, nb, ctx) {
        if (e.court) return { p: 'bf', t: 'w', w: 1.0 };
        const mid = Math.abs((ctx.u0 + ctx.u1) / 2 - ctx.L / 2) < 3.2;
        if (fl === 0) {
          if (same(e, front)) return mid ? { p: 'gr', t: 'g', w: 5.2, h: 2.4 } : { p: 'gr', t: 'w', w: 1.0, sill: 1.4 };
          return { p: 'gr', t: 'w', w: 1.0, sill: 1.4 };
        }
        if (same(e, front) && mid) return { p: 'bf', t: 'bp', w: 1.8, bw: 4.6 };
        return { p: 'bf', t: 'w', w: 1.25 };
      },
      onEdge(e, F, L) {
        if (!same(e, front)) return;
        // timber gable over the balcony stack, the garage ramp
        const um = L / 2, w = 7.5, rise = 3.2;
        H.tri(TR, '#6a4a34', F.P(um - w / 2, top, -0.4), F.P(um + w / 2, top, -0.4), F.P(um, top + rise, -0.4), F.n);
        for (let i = 0; i < 4; i++) { const t = i / 4; H.fq(TR, '#4c3527', F, um - w / 2 * (1 - t) - 0.1, um + w / 2 * (1 - t) + 0.1, top + rise * t, top + rise * t + 0.12, -0.42); }
        for (const s of [-1, 1]) H.beam(TR, '#4c3527', F.P(um + s * (w / 2 + 0.3), top - 0.1, -0.5), F.P(um, top + rise + 0.2, -0.5), 0.35, 0.3, F.n);
        H.quad(RF, '#5a514a', F.P(um - w / 2 - 0.3, top, -0.4), F.P(um, top + rise, -0.4), F.P(um, top + rise, 6), F.P(um - w / 2 - 0.3, top, 6), [-F.d[0], 1, -F.d[2]]);
        H.quad(RF, '#5a514a', F.P(um, top + rise, -0.4), F.P(um + w / 2 + 0.3, top, -0.4), F.P(um + w / 2 + 0.3, top, 6), F.P(um, top + rise, 6), [F.d[0], 1, F.d[2]]);
        H.slab(TR, '#bdb7ab', F, um - 3.4, um - 2.6, 0, 0.9, -6, 0); H.slab(TR, '#bdb7ab', F, um + 2.6, um + 3.4, 0, 0.9, -6, 0);
        H.hq(TR, '#6f6d69', F, um - 2.6, um + 2.6, 0.05, -6, 0, 1);
      },
    });
    built.add(id);
  });

  // ================================================================ 405 E CLARK (two new townhouse blocks)
  safe('405 E Clark', () => {
    const id = 'w286198554', f = fp(id); if (!f) return;
    const o = T.obb(T.clean(f.outer)), gap = 2.6;
    // the long axis runs north-south; split across x into two blocks
    const ex = Math.abs(Math.cos(o.ang)) > 0.7;   // long side along x?
    const blocks = ex ? [[-o.hu, -gap / 2, -o.hv, o.hv], [gap / 2, o.hu, -o.hv, o.hv]] : [[-o.hu, o.hu, -o.hv, -gap / 2], [-o.hu, o.hu, gap / 2, o.hv]];
    blocks.forEach((bk, bi) => {
      const ring = T.rotRect(o, ...bk), Y = [0, 3.4, 6.4, 9.4], top = Y[3] + 0.3;
      const es = T.edges(ring), front = es.find(e => facing(e, 'S'));
      T.tower(ring, [], {
        Y, par: 0.3, bay: 3.3, frame: '#2d3033', glass: '#1d252b', sill: null,
        paints: { db: [BR, '#3e3c3d'], tp: [TR, '#8f8279'], tl: [TR, '#13797b'], ts: [TR, '#a3968b'] },
        store: { frame: '#26292b', glass: '#25323a', canopy: '#2a2c2e' },
        cell(fl, e, k, nb, ctx) {
          const corner = same(e, front) && (bi === 0 ? k === 0 : k === nb - 1);
          if (fl === 0) return same(e, front) && k === Math.floor(nb / 2) ? { p: 'db', t: 'd', w: 1.6, dw: 1.0, head: 0.8 } : { p: 'db', t: 'w', w: 1.4, sill: 0.9 };
          if (corner) return { p: 'tl', t: 'w2', w: 1.9 };
          return { p: k % 3 === 1 ? 'ts' : 'tp', t: k % 2 ? 'w2' : 'w', w: k % 2 ? 1.9 : 1.0 };
        },
        onEdge(e, F, L) {
          for (let y = Y[1] + 0.25; y < top; y += 0.25) if (same(e, front) || e.L > 20) H.fq(TR, '#7d726a', F, 0, L, y - 0.012, y, -0.004);
          H.slab(MT, '#2a2b2d', F, -0.05, L + 0.05, Y[1] - 0.1, Y[1] + 0.15, -0.9, 0);    // the canopy over the ground floor
        },
      });
      H.ext(MT, '#2c2d2f', kit.offset(ring, 0.7), top - 0.05, top + 0.35, [kit.offset(ring, -0.05)]);   // overhanging roof edge
      if (front) { const p = front.F.P(front.L / 2, 0, 0); void p; entryWalk(front, front.L / 2, streetDist(front) - 4); }
    });
    // bike racks between the walks are bike-racks.js's; a strip of gravel and young trees along Clark
    built.add(id);
  });

  // ================================================================ 504 E STOUGHTON (slim white tower)
  safe('504 E Stoughton', () => {
    const id = 'w513154494', f = fp(id); if (!f) return;
    const ring = T.clean(f.outer), n = 6, Y = levels(3.4, 3.0, n), top = Y[n] + 0.8;
    T.tower(ring, [], {
      Y, par: 0.8, bay: 3.0, frame: '#2d3134', glass: '#1d252b', sill: null,
      paints: { wp: [TR, '#eef0ee'], gs: [TR, '#9aa0a4'], ob: [TR, '#c66a3d'] },
      store: { frame: '#2a2d30', glass: '#26343d', canopy: '#2c2f32' },
      cell(fl, e, k, nb, ctx) {
        if (fl === 0) return facing(e, 'S') && k === Math.floor(nb / 2) ? { p: 'ob', t: 'd', w: 2.2, name: '504' } : { p: 'ob', t: 'w', w: 1.6, sill: 0.6 };
        const grey = nb >= 3 ? k === nb - 1 : false;
        return { p: grey ? 'gs' : 'wp', t: 'w', w: grey ? 1.0 : 1.3 };
      },
      onEdge(e, F, L, rows) {
        for (const c of rows[1]) if (c.p === 'gs') for (let u = c.u0 + 0.15; u < c.u1; u += 0.3) H.fq(TR, '#878d91', F, u - 0.012, u + 0.012, Y[1], top, -0.005);
        H.slab(MT, '#3a3d40', F, -0.1, L + 0.1, top - 0.08, top + 0.1, -0.15, 0.3);
      },
    });
    built.add(id);
  });

  // ================================================================ 204 S FIFTH (siding over tuck-under parking)
  safe('204 S Fifth', () => {
    const id = 'w521856714', f = fp(id); if (!f) return;
    const ring = T.clean(f.outer), n = 5, Y = levels(2.8, 2.95, n), top = Y[n] + 0.5;
    T.tower(ring, [], {
      Y, par: 0.5, bay: 3.2, frame: '#f2f1ec', glass: '#1e262b', sill: null,
      paints: { sd: [TR, '#c9bb9f'], st: [TR, '#8f877b'] },
      cell(fl, e, k, nb, ctx) {
        if (fl === 0) return facing(e, 'N') || facing(e, 'S') ? { p: 'st', t: 'w', w: 1.0, sill: 1.3 } : { p: 'st', t: 'g', w: 2.7, h: 2.5 };
        return { p: 'sd', t: k % 3 === 1 ? 'w2' : 'w', w: k % 3 === 1 ? 1.9 : 1.1 };
      },
      onEdge(e, F, L) { for (let y = Y[1] + 0.25; y < top; y += 0.25) H.fq(TR, '#b8aa8f', F, 0, L, y - 0.012, y, -0.004); H.slab(TR, '#efede6', F, -0.1, L + 0.1, top - 0.25, top + 0.1, -0.25, 0.2); },
    });
    built.add(id);
  });

  // ================================================================ low commercial buildings
  // simple(id, o): one or two storeys, paints, a sign band, shop doors from DOORS, storefronts on the faces named in o.store
  function simple(id, o) {
    const f = fp(id); if (!f) return null;
    const ring = T.clean(f.outer, 0.3), Y = o.Y || [0, o.h || 4.6], n = Y.length - 1, par = o.par ?? 1.0, top = Y[n] + par;
    const r = T.tower(ring, [], {
      Y, par, bay: o.bay || 3.2, frame: o.frame || '#2b2e31', glass: o.glass || '#1e272d', sill: o.sill || null, lo: o.lo,
      paints: o.paints, balc: o.balc, store: o.storeOpt || { frame: '#2b2e31', glass: '#2a3943', canopy: o.canopy || '#2f3336', signC: o.signC || '#f3f1ea' },
      parP: o.parP,
      cell(fl, e, k, nb, ctx) {
        if (fl === 0) { const dn = doorOn(e, ctx.u0, ctx.u1); if (dn) return { p: o.doorP || o.p0, t: 'd', name: o.noName ? null : dn, w: o.doorW || 3.0 }; }
        return o.cell(fl, e, k, nb, ctx);
      },
      onEdge(e, F, L, rows) {
        if (o.band) H.slab(o.band[0], o.band[1], F, -0.08, L + 0.08, top - (o.band[2] ?? 0.9), top + 0.06, -(o.band[3] ?? 0.12), 0);
        if (o.onEdge) o.onEdge(e, F, L, rows);
      },
    });
    built.add(id);
    return { ring, top, r };
  }

  // the 500-block strip on University (Yatai, Foundation Repair, Food & Liquor, JB Hawks) and its parking lot
  safe('500 block strip', () => {
    const s = simple('w523951920', {
      h: 4.4, par: 1.6, p0: 'ef', paints: { ef: [TR, '#c9b08a'], bk: [BR, '#8d5a40'] }, band: [TR, '#7b5a3f', 1.1, 0.25], canopy: '#6c4a33', signC: '#3a291d',
      cell: (fl, e, k) => (facing(e, 'N') ? { p: 'ef', t: k % 4 === 3 ? 'n' : 's' } : { p: 'bk', t: 'n' }),
    });
    if (!s) return;
    // (the lot in front, its stripes and cars are streets-campustown.js's)
  });

  // U-Haul self-storage: ribbed metal, overhead doors, the mural, trucks in the yard
  safe('U-Haul', () => {
    const s = simple('w286198564', {
      h: 7.6, par: 0.5, p0: 'mw', paints: { mw: [TR, '#e7e8e4'], mb: [TR, '#a9cfe0'], mt: [TR, '#d8b98c'] }, noName: true,
      cell: (fl, e, k, nb, ctx) => {
        const p = ctx.wx < -655 ? 'mt' : (k % 5 === 2 ? 'mb' : 'mw');
        if (facing(e, 'S') && k % 4 === 1) return { p, t: 'od', w: 3.6, h: 4.0 };
        if (facing(e, 'S') && k % 4 === 3) return { p, t: 'd', w: 1.2, dw: 1.0, head: 4.6 };
        return { p, t: 'n' };
      },
      onEdge: (e, F, L) => {
        for (let u = 0.2; u < L; u += 0.45) H.fq(TR, '#c9cbc7', F, u - 0.03, u + 0.03, 0.15, 7.9, -0.006);   // ribs
        if (facing(e, 'S') && L > 40) { T.signBoard(F, 'U-HAUL', L * 0.62, 5.2, 1.2, '#e8e9e5', '#d9531f', -0.08, 0.5, 0.25); T.sign(F, 'SELF STORAGE', L * 0.62, 4.5, 0.45, '#3b4b6b', -0.1); }
        if (facing(e, 'E') || facing(e, 'W')) T.sign(F, 'U-HAUL', L / 2, 5.4, 1.1, '#d9531f', -0.03);
      },
    });
    if (!s) return;
    // box trucks in the yard south of the building (white cab, orange-and-white box, no logos)
    const truck = (x, z, ang, len = 7.5) => {
      const c = Math.cos(ang), sn = Math.sin(ang), P = (u, v) => [x + u * c - v * sn, z + u * sn + v * c];
      const bx = (u0, u1, y0, y1, hw, col, M = MT) => { const g = kit.box(u1 - u0, y1 - y0, hw * 2, (u0 + u1) / 2, y0, 0); g.rotateY(-ang); g.translate(x, 0, z); H.add(M, g, col); };
      bx(-len / 2, len / 2 - 2.0, 1.0, 3.6, 1.2, '#f1f1ed'); bx(-len / 2, len / 2 - 2.0, 2.6, 3.55, 1.22, '#d9531f');
      bx(len / 2 - 2.0, len / 2, 0.55, 2.4, 1.1, '#f1f1ed'); bx(len / 2 - 1.2, len / 2 - 0.15, 1.6, 2.3, 1.12, '#1f272d', GL);
      bx(-len / 2 + 0.3, len / 2 - 0.3, 0.25, 0.95, 1.0, '#2a2c2e');
      for (const u of [-len / 2 + 1.2, len / 2 - 1.1]) for (const v of [-1.05, 1.05]) { const p = P(u, v); const g = new THREE.CylinderGeometry(0.45, 0.45, 0.3, 8); g.rotateX(Math.PI / 2); g.rotateY(-ang); g.translate(p[0], 0.45, p[1]); H.add(MT, g, '#1c1d1f'); }
      const p = P(0, 0); kit.collideBox(p[0], p[1], len, 2.4, ang, 3.6);
    };
    for (let i = 0; i < 5; i++) truck(-676 + i * 3.6, -1046.5 - (i % 2) * 0.3, -Math.PI / 2, 7.2);
    truck(-600, -1046, 0, 6.2);
    for (let i = 0; i < 4; i++) cars.push({ x: -628 + i * 2.8, z: -1046, ang: Math.PI / 2 });
  });

  // AutoZone
  safe('AutoZone', () => {
    simple('w546353377', {
      h: 5.2, par: 1.2, p0: 'wh', paints: { wh: [TR, '#e9e8e3'], gy: [TR, '#b9bab6'] }, band: [TR, '#c8202a', 1.0, 0.18], noName: true,
      cell: (fl, e, k, nb, ctx) => (facing(e, 'N') ? (Math.abs((ctx.u0 + ctx.u1) / 2 - ctx.L / 2) < 1.7 ? { p: 'wh', t: 'd', w: 3.2 } : { p: 'wh', t: k % 2 ? 's' : 'n' }) : { p: 'gy', t: 'n' }),
      onEdge: (e, F, L) => { H.slab(TR, '#e2762a', F, -0.08, L + 0.08, 5.45, 5.6, -0.2, 0); if (facing(e, 'N')) T.sign(F, 'AUTOZONE', L / 2, 5.55, 0.62, '#f5f5f2', -0.22); },
    });
  });

  // Circle K (the store; the pump canopy is mapped separately)
  safe('Circle K', () => simple('w292815767', {
    h: 4.4, par: 0.9, p0: 'wh', paints: { wh: [TR, '#ecebe6'], rd: [TR, '#c62a24'] }, band: [TR, '#c62a24', 0.9, 0.2], signC: '#ffffff', canopy: '#c62a24',
    cell: (fl, e, k) => (facing(e, 'E') || facing(e, 'N') ? { p: 'wh', t: 's' } : { p: 'wh', t: 'n' }),
  }));
  // Car-X: tan block with service bays under a black barrel awning
  safe('Car-X', () => simple('w286198546', {
    h: 4.8, par: 0.8, p0: 'tn', paints: { tn: [BR, '#b89c78'], gy: [TR, '#cfcbc2'] }, band: [TR, '#3b3b3c', 0.6, 0.15],
    cell: (fl, e, k, nb) => (facing(e, 'N') ? { p: 'tn', t: k === 0 ? 's' : 'od', w: 3.4, h: 3.8, col: '#dfe3e6' } : { p: 'tn', t: 'n' }),
  }));
  // Far East Grocery: a brick box under a sea-blue mural
  safe('Far East Grocery', () => simple('w286198552', {
    h: 4.6, par: 0.8, p0: 'mu', paints: { mu: [TR, '#4f86b3'], bk: [BR, '#8e4b37'] }, canopy: '#b52b25', signC: '#fff4e0',
    cell: (fl, e) => ({ p: facing(e, 'E') || facing(e, 'S') ? 'mu' : 'bk', t: 'n' }),
    onEdge: (e, F, L) => {
      if (!(facing(e, 'E') || facing(e, 'S'))) return;
      // mural: a pale sky band, waves, a boat, a figure (simple painted shapes)
      H.fq(TR, '#9cc3dd', F, 0.1, L - 0.1, 3.4, 5.3, -0.01);
      for (let u = 0.5; u < L - 1; u += 2.4) H.fq(TR, '#2f5f8f', F, u, u + 1.6, 0.6 + (u % 3) * 0.2, 1.0 + (u % 3) * 0.2, -0.012);
      H.fq(TR, '#e9d9b8', F, L * 0.3, L * 0.3 + 0.8, 1.2, 4.2, -0.012); H.fq(TR, '#6b4a2f', F, L * 0.12, L * 0.12 + 2.2, 1.6, 2.0, -0.012);
    },
  }));
  // Eastern Engineering, The HDF Group (tan split-face block offices)
  safe('Eastern Engineering', () => simple('w619863671', {
    h: 4.4, par: 0.8, p0: 'sf', paints: { sf: [TR, '#a8977f'], bd: [TR, '#8c7b66'] }, band: [TR, '#8c7b66', 0.8, 0.08],
    cell: (fl, e, k) => ({ p: 'sf', t: facing(e, 'S') ? 's' : 'w', w: 1.2, sill: 1.2 }),
  }));
  safe('HDF Group', () => simple('w619863672', {
    h: 4.2, par: 1.0, p0: 'sf', paints: { sf: [TR, '#b3a48e'], bd: [TR, '#8f806c'] }, band: [TR, '#8f806c', 1.0, 0.06],
    cell: (fl, e, k, nb, ctx) => ({ p: 'sf', t: facing(e, 'S') ? (k % 3 === 0 ? 's' : 'w') : 'w', w: 0.9, sill: 1.1, head: 1.6 }),
    onEdge: (e, F, L) => { if (facing(e, 'S') && L > 20) H.slab(TR, '#99897a', F, L * 0.25, L * 0.75, 5.2, 6.6, 2.0, 6.0); },
  }));
  // College Chefs (411 E Park): brick below, beige siding above, a hipped roof with deep eaves
  safe('College Chefs', () => {
    const s = simple('w284332675', {
      Y: [0, 3.4, 6.4], par: 0, p0: 'bk', paints: { bk: [BR, '#7d3a2e'], sd: [TR, '#d6c9a8'] }, frame: '#2a2c2e', doorW: 2.0,
      cell: (fl, e, k) => ({ p: fl === 0 ? 'bk' : 'sd', t: 'w2', w: 1.6, sill: fl === 0 ? 1.0 : 0.9, fr: '#2a2c2e' }),
      onEdge: (e, F, L) => { H.slab(TR, '#c9b48e', F, -0.05, L + 0.05, 0, 0.7, -0.06, 0); },
    });
    if (s) { const o = T.obb(s.ring); H.hip(RF, '#5a5550', o.cx - o.hu, o.cx + o.hu, o.cz - o.hv, o.cz + o.hv, 6.4, 2.2, 1.0); }
  });
  // Planned Parenthood (302 E Stoughton): a tall single storey of red brick with small high windows
  safe('Planned Parenthood', () => simple('w286198562', {
    h: 6.4, par: 0.6, p0: 'bk', paints: { bk: [BR, '#8f4636'] }, doorW: 2.0, noName: false,
    cell: (fl, e, k) => ({ p: 'bk', t: k % 2 ? 'w' : 'n', w: 0.8, sill: 4.4, head: 0.9 }),
  }));
  // 302 E University: a little orange-and-white storefront building
  safe('302 E University', () => simple('w546353378', {
    h: 4.2, par: 0.9, p0: 'wh', paints: { wh: [TR, '#eceae4'], or: [TR, '#e0682b'] }, band: [TR, '#e0682b', 0.9, 0.15],
    cell: (fl, e, k) => (facing(e, 'N') || facing(e, 'E') ? { p: 'wh', t: k % 3 === 2 ? 'od' : 's', w: 3.0, h: 3.2 } : { p: 'wh', t: 'n' }),
  }));
  // Bethel AME Church: red brick, hipped shingle roof, a front gable over the entry
  safe('Bethel AME', () => {
    const id = 'w284332667', f = fp(id); if (!f) return;
    const ring = T.clean(f.outer), es = T.edges(ring), front = es.filter(e => facing(e, 'N')).sort((a, b) => b.L - a.L)[0];
    T.tower(ring, [], {
      Y: [0, 3.6], par: 0, bay: 3.0, frame: '#f1f0ec', paints: { bk: [BR, '#9a4632'] }, roof: false, sill: '#d8d2c6',
      cell: (fl, e, k, nb, ctx) => (same(e, front) && k === Math.floor(nb / 2) ? { p: 'bk', t: 'd', w: 2.0, dw: 1.6, head: 0.3, fr: '#6b3a26' } : { p: 'bk', t: 'w', w: 1.1, sill: 0.9, head: 0.5 }),
    });
    const o = T.obb(ring);
    H.hip(RF, '#6a6a68', o.cx - o.hu, o.cx + o.hu, o.cz - o.hv, o.cz + o.hv, 3.6, 2.4, 0.5);
    if (front) {
      const F = front.F, um = front.L / 2, w = 5.2, d = 3.0;
      H.slab(BR, '#9a4632', F, um - w / 2, um + w / 2, 0, 3.6, -d, 0);
      const yt = 3.6 + w / 2 * 0.75;
      H.tri(TR, '#efece4', F.P(um - w / 2, 3.6, -d), F.P(um + w / 2, 3.6, -d), F.P(um, yt, -d), F.n);
      H.quad(RF, '#6a6a68', F.P(um - w / 2 - 0.3, 3.4, -d - 0.3), F.P(um, yt + 0.1, -d - 0.3), F.P(um, yt + 0.1, 0.5), F.P(um - w / 2 - 0.3, 3.4, 0.5), [-F.d[0], 1, -F.d[2]]);
      H.quad(RF, '#6a6a68', F.P(um, yt + 0.1, -d - 0.3), F.P(um + w / 2 + 0.3, 3.4, -d - 0.3), F.P(um + w / 2 + 0.3, 3.4, 0.5), F.P(um, yt + 0.1, 0.5), [F.d[0], 1, F.d[2]]);
      H.fq(MT, '#6b3a26', F, um - 0.9, um + 0.9, 0, 2.4, -d - 0.01);
      T.sign(F, 'BETHEL A.M.E. CHURCH', um, 2.75, 0.22, '#f4f0e6', -d - 0.03);
      H.slab(TR, C.conc, F, um - 1.6, um + 1.6, 0, 0.18, -d - 1.2, -d);
      for (const s of [-1, 1]) { const p = F.P(um + s * (w / 2 - 0.2), 0, -d / 2); void p; }
      const c = F.P(um, 0, -d / 2); kit.collideBox(c[0], c[2], w, d, -Math.atan2(F.d[2], F.d[0]), 3.6);
      entryWalk(front, um, streetDist(front) - 4 - d);
    }
    built.add(id);
  });

  // ================================================================ east of Wright: Medical Office, ImpactLife, Perkins, Hampton Inn, Durst
  safe('Medical Office Building', () => simple('w286198559', {
    Y: [0, 4.2, 8.4, 12.0], par: 0.9, p0: 'bk', paints: { bk: [BR, '#8e3f2f'] }, frame: '#2f3235', sill: '#d3c9b4',
    cell: (fl, e, k, nb) => (fl < 2 ? (fl === 0 ? { p: 'bk', t: 'w', w: 1.25, sill: 0.9, head: 0.15, fr: '#2f3235' } : { p: 'bk', t: 'w', w: 1.25, sill: 0.0, head: 0.6, fr: '#2f3235' }) : { p: 'bk', t: 'w', w: 1.3, sill: 0.9, head: 0.8 }),
    onEdge: (e, F, L) => { H.slab(TR, '#d6ccb6', F, -0.1, L + 0.1, 12.0, 12.9, -0.25, 0.3); H.slab(TR, '#d6ccb6', F, -0.05, L + 0.05, 8.25, 8.45, -0.08, 0); H.slab(TR, '#cfc6b3', F, -0.03, L + 0.03, 0, 0.8, -0.06, 0); },
  }));
  safe('ImpactLife', () => simple('w286198549', {
    h: 4.8, par: 0.9, p0: 'bk', paints: { bk: [BR, '#9b4a35'], tn: [TR, '#cbbd9f'] }, band: [TR, '#cbbd9f', 0.9, 0.1],
    cell: (fl, e, k, nb, ctx) => (facing(e, 'W') && k === Math.floor(nb / 2) ? { p: 'bk', t: 'd', w: 3.0, name: 'ImpactLife' } : { p: 'bk', t: 'w', w: 1.8, sill: 0.9 }),
    storeOpt: { frame: '#2b2e31', glass: '#2a3943', canopy: '#1f4f8f', signC: '#ffffff' },
    onEdge: (e, F, L) => { if (facing(e, 'W') || facing(e, 'N')) H.slab(MT, '#1f4f8f', F, L * 0.15, L * 0.85, 4.5, 5.3, -0.1, 0); },
  }));
  safe('Perkins', () => {
    const s = simple('w238267977', {
      h: 4.0, par: 0.2, p0: 'tn', paints: { tn: [TR, '#c7b392'], st: [BR, '#9a6a4a'] }, canopy: '#2f5b3a', signC: '#f5efdc',
      cell: (fl, e, k, nb) => ({ p: k % 4 === 0 ? 'st' : 'tn', t: facing(e, 'S') || facing(e, 'W') ? (k % 4 === 0 ? 'n' : 's') : 'n' }),
      onEdge: (e, F, L, rows) => {
        if (!(facing(e, 'S') || facing(e, 'W'))) return;
        // green-and-white striped awnings over the windows
        for (const c of rows[0]) if (c.t === 's') for (let i = 0; i < 6; i++) { const u0 = c.u0 + 0.2 + (c.u1 - c.u0 - 0.4) * i / 6, u1 = c.u0 + 0.2 + (c.u1 - c.u0 - 0.4) * (i + 1) / 6; H.quad(MT, i % 2 ? '#f1f0ea' : '#2f6b45', F.P(u0, 3.0, -1.0), F.P(u1, 3.0, -1.0), F.P(u1, 3.7, 0), F.P(u0, 3.7, 0), [F.n[0], 1.3, F.n[2]]); }
      },
    });
    if (s) { const o = T.obb(s.ring); H.hip(RF, '#7d6e5a', o.cx - o.hu, o.cx + o.hu, o.cz - o.hv, o.cz + o.hv, 4.2, 2.0, 0.6); }
  });
  safe('Durst block', () => simple('w266066622', {
    Y: [0, 4.4, 8.4], par: 0.8, p0: 'rb', paints: { rb: [BR, '#93402f'], gb: [BR, '#a9a59c'] }, frame: '#2d3134', sill: '#cfc8b8',
    cell: (fl, e, k) => (fl === 0 ? { p: 'rb', t: facing(e, 'S') || facing(e, 'W') ? 's' : 'w', w: 1.4 } : { p: 'gb', t: 'w', w: 1.5, sill: 1.0 }),
    onEdge: (e, F, L) => { H.slab(TR, '#d4cdbd', F, -0.05, L + 0.05, 4.2, 4.5, -0.1, 0); if (facing(e, 'S') && L > 15) T.sign(F, 'DURST CYCLE', L / 2, 3.65, 0.5, '#f3f3ef', -0.06); },
  }));
  safe('Hampton Inn', () => {
    const id = 'w238267975', f = fp(id); if (!f) return;
    const ring = T.clean(f.outer), n = 4, Y = levels(3.8, 3.0, n), top = Y[n] + 1.2;
    const es = T.edges(ring), front = es.filter(e => facing(e, 'N')).sort((a, b) => b.L - a.L)[0];
    T.tower(ring, [], {
      Y, par: 1.2, bay: 3.6, frame: '#e4e0d6', glass: '#1f282e', sill: null,
      paints: { ef: [TR, '#e6dfcf'], rd: [TR, '#9a4a3a'], bs: [TR, '#b9a98f'] },
      store: { frame: '#2b2e31', glass: '#2a3943', canopy: false, signC: '#ffffff' },
      cell(fl, e, k, nb, ctx) {
        if (fl === 0 && same(e, front) && ctx.u0 <= ctx.L * 0.5 && ctx.u1 > ctx.L * 0.5) return { p: 'bs', t: 'd', w: 3.2 };
        if (fl === 0) { const dn = doorOn(e, ctx.u0, ctx.u1); if (dn) return { p: 'bs', t: 'd', w: 3.0 }; }
        return { p: fl === 0 ? 'bs' : 'ef', t: 'w', w: 1.7, sill: 0.8 };
      },
      onEdge(e, F, L) {
        H.slab(TR, '#9a4a3a', F, -0.1, L + 0.1, top - 0.9, top + 0.1, -0.2, 0.3);
        for (let fl = 1; fl < n; fl++) H.slab(TR, '#d7cfbd', F, -0.03, L + 0.03, Y[fl] - 0.1, Y[fl] + 0.1, -0.06, 0);
        if (!same(e, front)) return;
        // porte-cochere: four piers and a red gabled roof over the drive
        const um = L / 2, w = 9, d = 8, yb = 4.6;
        for (const [du, dd] of [[-w / 2, -d + 0.4], [w / 2, -d + 0.4]]) { const p = F.P(um + du, 0, dd); H.bx(TR, '#c9b9a0', p[0] - 0.4, p[0] + 0.4, 0, yb, p[2] - 0.4, p[2] + 0.4); kit.collideBox(p[0], p[2], 0.8, 0.8, 0, yb); }
        H.slab(TR, '#e6dfcf', F, um - w / 2 - 0.5, um + w / 2 + 0.5, yb, yb + 0.6, -d, 0);
        const yt = yb + 0.6 + 2.6;
        H.tri(TR, '#e6dfcf', F.P(um - w / 2 - 0.5, yb + 0.6, -d), F.P(um + w / 2 + 0.5, yb + 0.6, -d), F.P(um, yt, -d), F.n);
        H.quad(RF, '#8e3a2c', F.P(um - w / 2 - 0.8, yb + 0.5, -d - 0.3), F.P(um, yt + 0.15, -d - 0.3), F.P(um, yt + 0.15, 0), F.P(um - w / 2 - 0.8, yb + 0.5, 0), [-F.d[0], 1, -F.d[2]]);
        H.quad(RF, '#8e3a2c', F.P(um, yt + 0.15, -d - 0.3), F.P(um + w / 2 + 0.8, yb + 0.5, -d - 0.3), F.P(um + w / 2 + 0.8, yb + 0.5, 0), F.P(um, yt + 0.15, 0), [F.d[0], 1, F.d[2]]);
        T.sign(F, 'HAMPTON INN', um, yb + 1.2, 0.55, '#8e3a2c', -d - 0.03);
        T.sign(F, 'HAMPTON INN', L * 0.8, top - 0.75, 0.6, '#ffffff', -0.22);
      },
    });
    T.roofClutter(ring, Y[n] + 0.12, 5, rnd);
    for (let x = 180; x <= 244; x += 2.75) { T.walkAB([x, -1052], [x, -1046.8], 0.1, '#e9e7df', 0.055); if (rnd() < 0.55) cars.push({ x: x + 1.37, z: -1049.4, ang: Math.PI / 2 }); }
    built.add(id);
  });

  // ================================================================ the walk-ups and houses
  const SPEC = {
    w512124274: { style: 'redSiding', n: 4 }, w512124275: { style: 'redSiding', n: 3 }, w245375000: { style: 'redSiding', n: 4 },
    w511565052: { style: 'spandrel' }, w513425585: { style: 'brown' }, w292815519: { style: 'buff' }, w245487849: { style: 'tan' },
    w511577340: { style: 'vinylB' }, w245487844: { style: 'spandrel' }, w513145181: { style: 'brown' }, w512124276: { style: 'redSiding', n: 4 },
    w245375022: { style: 'tan' }, w511577342: { style: 'buff' }, w520409759: { style: 'vinylT' }, w511565051: { style: 'spandrel' },
  };
  const fresh = ['r20964020', 'w286198564', 'r15798712', 'w1373411256', 'w238267975', 'w523951920', 'w1092960575', 'w286198559', 'w619863663', 'w619863672',
    'w286198554', 'w286198549', 'w513188280', 'r3795330', 'w619863664', 'w266066622', 'w546353377', 'w867806191', 'w284332667', 'w284332675', 'w286198562',
    'w546353378', 'w238267977', 'w619863671', 'w513154494', 'w521856714', 'w286198552', 'w292815767', 'w286198546'];
  for (const id of meta.osm) {
    if (built.has(id) || fresh.includes(id)) continue;
    safe(id, () => { const f = fp(id); if (!f) return; if (f.h < 8.5 && !SPEC[id]) house(id); else walkup(id, SPEC[id] || {}); });
  }

  const group = H.finish({ roofKind: 2 });
  const missing = meta.osm.filter(id => !built.has(id)); if (missing.length) console.warn('campustown-towers-north: not built', missing.join(' '));
  const pc = parkedCars(kit, cars, { seed: 31 });
  if (pc) { group.add(pc.mesh); group.userData.tris = (group.userData.tris || 0) + pc.n * 300; }
  group.userData.built = built.size;
  return { object: group };
}
